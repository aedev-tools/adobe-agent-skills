const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dir = __dirname + '/../skills/after-effects/scripts/';
function load(file) {
    return fs.readFileSync(dir+file,'utf8').replace(/^#include "([^"]+)"/gm,
        (_, f) => f==='lib/json2.jsx' ? '' : load(f));
}
function fixture(options={}) {
    let result, depth=0, renders=0;
    class AVLayer {}
    class FootageItem {}
    class TextLayer extends AVLayer {
        constructor() {
            super();
            this.name='Title';
            this.index=1;
            this.source=null;
            this.doc={text:'Hello',boxText:true,boxOverflow:true};
        }
        property() {
            return {property:()=>({
                value:{...this.doc},setValue:d=>this.doc=d,
                canAddToMotionGraphicsTemplate:()=>true,
                addToMotionGraphicsTemplateAs:(c,label)=>{c.labels.push(label); return true;}
            })};
        }
        sourceRectAtTime(){return {width:80,height:20};}
    }
    const items=[];
    class CompItem {
        constructor(name) {
            this.name=name;
            this.id=items.push(this);
            this.title = new TextLayer();
            this.numLayers=1;
            this.usedIn=[];
            this.time=0;
            this.labels=[];
        }
        layer(){return this.title;}
        duplicate(){return new CompItem(this.name);}
        get motionGraphicsTemplateControllerCount(){return this.labels.length;}
        getMotionGraphicsTemplateControllerName(i){return this.labels[i-1];}
    }
    const comp = new CompItem('Main');
    const jobs=[], files=new Map();
    const renderQueue = {
        get numItems(){return jobs.length;}, item:i=>jobs[i-1],
        items:{add(c){
            let file=new File('/tmp/default.'+(options.suffix || 'mov'));
            const om={get file(){return file;},set file(v){file=new File(options.override || v.fsName);}};
            const job={comp:c,numOutputModules:1,outputModule:()=>om,remove(){jobs.splice(jobs.indexOf(job),1);}};
            jobs.push(job);
            return job;
        }},
        render(){
            renders++;
            for(const job of jobs){
                job.status=2;
                files.set(job.outputModule(1).file.fsName,options.empty ? 0 : 42);
            }
        }
    };
    class File {constructor(path){this.fsName=path;this.exists=files.has(path);this.length=files.get(path);this.parent={exists:true};}}
    const project={activeItem:comp,itemByID:id=>items[id-1],item:i=>items[i-1],
        get numItems(){return items.length;},renderQueue};
    const context = vm.createContext({app:{project,beginUndoGroup(){depth++;},endUndoGroup(){depth--;}},
        AVLayer,CompItem,TextLayer,FootageItem,File,PropertyType:{PROPERTY:1},ParagraphDirection:{DIRECTION_RIGHT_TO_LEFT:1,DIRECTION_LEFT_TO_RIGHT:2},
        ParagraphJustification:{RIGHT_JUSTIFY:1,LEFT_JUSTIFY:2},RQItemStatus:{QUEUED:1,DONE:2},
        capture:x=>result=JSON.parse(JSON.stringify(x))});
    return {items,comp,jobs,CompItem,get renders(){return renders;}, run(name,args){
        result=null;
        context.input=args;
        const src=load(name+'.jsx');
        vm.runInContext('readArgs=function(){return input;};writeResult=capture;\n'+src,context);
        assert.equal(depth,0);
        return result;
    }};
}
const row={name:'HE',locale:'he',text:{Title:'שלום'}};
test('localize on a duplicate and apply RTL',()=>{
    const f=fixture();
    assert.equal(f.run('localization',row).error,undefined);
    assert.equal(f.comp.title.doc.text,'Hello');
    assert.equal(f.items[1].title.doc.text,'שלום');
    assert.equal(f.items[1].title.doc.direction,1);
});
test('fill prevalidates every row and honors dry run',()=>{
    const f=fixture();
    assert.ok(f.run('template-fill',{variants:[row,{name:'Bad',text:{Missing:'x'}}]}).error);
    assert.equal(f.run('template-fill',{...row,dryRun:true}).error,undefined);
    assert.equal(f.items.length,1);
});
test('queue only by default, refuse immediate render beside other queued items',()=>{
    const f=fixture();
    const args={variants:[{...row,output:'/tmp/HE.mov'}]};
    assert.equal(f.run('render-variations',args).error,undefined);
    assert.equal(f.jobs.length,1);
    assert.equal(f.renders,0);
    f.jobs[0].status=1;
    f.jobs[0].render=true;
    assert.ok(f.run('render-variations',{variants:[{...row,name:'B',output:'/tmp/B.mov'}],render:true}).error);
    assert.equal(f.renders,0);
    assert.equal(f.items.length,2);
});
test('overflow returns one issue per layer',()=>{
    const f=fixture();
    assert.equal(f.run('text-overflow',{maxWidth:40}).issues.length,1);
});
test('dependency traversal deduplicates shared parents',()=>{
    const f=fixture(), a=new f.CompItem('A'), b=new f.CompItem('B'), top=new f.CompItem('Top');
    f.comp.usedIn=[a,b];a.usedIn=[top];b.usedIn=[top];
    assert.equal(f.run('asset-dependency-map',{itemId:1}).comps.length,3);
});
test('MOGRT checks controls, dry-run and export guard',()=>{
    const f=fixture();
    const a={name:'Sample',controls:[{layer:'Title',label:'Title'}]};
    assert.ok(f.run('mogrt-builder',{outputFolder:'/tmp'}).error);
    assert.equal(f.run('mogrt-builder',{...a,dryRun:true}).error,undefined);
    assert.equal(f.comp.labels.length,0);
    assert.equal(f.run('mogrt-builder',a).error,undefined);
    assert.deepEqual(f.comp.labels,['Title']);
});
test('a misplaced dryRun does not silently create versions',()=>{
    const f=fixture();
    assert.ok(f.run('template-fill',{variants:[{...row,dryRun:true}]}).error);
    assert.equal(f.items.length,1);
});
test('render requires an explicit flag and distinct paths',()=>{
    const f=fixture();
    const a={...row,output:'/tmp/Spot.mov'};
    assert.ok(f.run('render-variations',{variants:[a,{...a,name:'Other'}]}).error);
    assert.equal(f.items.length,1);
    assert.equal(f.run('render-variations',{...a,render:true}).rendered,1);
    assert.equal(f.renders,1);
});

test('abort on mismatched module extension or rewritten path and remove pending jobs',()=>{
    for(const opts of [{suffix:'mp4'},{override:'/tmp/forced.mov'}]) {
        const f=fixture(opts);
        const r=f.run('render-variations',{...row,output:'/tmp/Promo.mov',render:true});
        assert.match(r.error,/output/i);
        assert.equal(f.renders,0);
        assert.equal(f.jobs.length,0);
    }
});
test('render verification requires a nonempty file and reports its path',()=>{
    const a={...row,output:'/tmp/Spot.mov',render:true};
    assert.ok(fixture({empty:true}).run('render-variations',a).error);
    const r=fixture().run('render-variations',a);
    assert.deepEqual(r.outputs,[{path:a.output,bytes:42}]);
});
test('MOGRT catches expression errors in named groups',()=>{
    const f=fixture();
    const old=f.comp.title.property;
    f.comp.title.property=function(k){
        if(k==='ADBE Transform Group') return {numProperties:1,property:()=>({
            propertyType:1,canSetExpression:true,expressionError:'bad expression'
        })};
        return old.call(this,k);
    };
    assert.match(f.run('mogrt-builder',{name:'M',controls:[{layer:'Title'}]}).error,/bad expression/);
});
test('completed items can still have render=true in AE',()=>{
    const f=fixture();
    f.run('render-variations',{...row,output:'/tmp/Done.mov'});
    Object.assign(f.jobs[0],{status:2,render:true});
    assert.equal(f.run('render-variations',{...row,name:'Next',output:'/tmp/Next.mov',render:true}).rendered,1);
});
test('queue the existing comp without duplicating it',()=>{
    const f=fixture();
    const r=f.run('render-variations',{existing:true,output:'/tmp/Existing.mov'});
    assert.equal(r.queued,1);
    assert.equal(f.items.length,1);
    assert.ok(f.run('render-variations',{existing:true,...row,output:'/tmp/No.mov'}).error);
});
test('Windows drive paths can be used for rendering',()=>{
    const f=fixture();
    const r=f.run('render-variations',{existing:true,output:'C:/Renders/Title.mov',dryRun:true});
    assert.equal(r.dryRun,true);
});
