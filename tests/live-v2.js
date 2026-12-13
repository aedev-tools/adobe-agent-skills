// Run only with a clean empty project. Leaves a disposable saved fixture open for inspection.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const scripts = path.resolve(__dirname, '../skills/after-effects/scripts');
function run(name, args) {
    const file = name.includes('/') ? path.resolve(__dirname,name+'.jsx') : path.join(scripts,name+'.jsx');
    const raw = execFileSync('bash',[path.join(scripts,'runner.sh'),'--background',file,JSON.stringify(args)],{timeout:70000});
    const result = JSON.parse(raw);
    assert.ok(!result.error && result.success !== false, raw.toString());
    return result;
}
const directory = fs.mkdtempSync('/tmp/aedev-live.');
const fixture = run('fixture/setup',{directory});
console.log(fixture);
function copy(name) { return run('fixture/copy',{...fixture,name}).id; }
function check(name, args, compId = fixture.id) {
    const response = run(name,{compId,...args});
    console.log(name,JSON.stringify(response).slice(0,220));
    return response;
}
const target={type:'text'}, layerNames=['Title','Subtitle'];
const baseline=run('project-diff',{}).baseline;
const batch=copy('Batch');
assert.equal(run('project-overview',{mode:'search',type:'comp',nameContains:'Batch'}).items[0].id,batch);
assert.ok(run('project-diff',{baseline}).total>0);
const actions=[{op:'animate-in',opacity:[0,100],offsetY:80,duration:0.6,ease:'smooth'},{op:'stagger',frames:3}];
assert.equal(check('batch-execute',{target,actions,dryRun:true},batch).wouldModify,3);
assert.equal(check('batch-execute',{target,actions},batch).modified,3);
const detail=check('layer-detail',{layerNames:['Title'],transformOnly:['ADBE Opacity']},batch);
assert.equal(detail.layers[0].transform['ADBE Opacity'].numKeys,2);
for (const [name,args] of Object.entries({
    'batch-transform':{values:{rotation:12,position:[100,120]}},
    'batch-keyframes':{property:'opacity',keys:[[0,0],[1,100]],ease:'smooth'},
    'batch-effects':{effects:[{matchName:'ADBE Slider Control',params:{'ADBE Slider Control-0001':42}}]},
    'animate-in-out':{duration:0.3,offsetY:25},stagger:{frames:2}
})) check(name,{target,...args},copy(name));
const design=copy('Design');
for (const [name,args] of Object.entries({
    'align-distribute':{mode:'center-x'},'grid-layout':{columns:2},
    'color-replace':{from:'#ffffff',to:'#11ccff'},'text-animator':{unit:'words',duration:0.6},
    'auto-background':{padding:20},'controller-builder':{property:'opacity'},
    'motion-path':{points:[[40,50],[100,100],[400,200]],duration:1},
    'loop-builder':{property:'position',type:'cycle'},'responsive-layout':{width:1080,height:1920}
})) check(name,{layerNames,...args},design);
assert.equal(check('preflight',{},design).issueCount,0);
check('asset-dependency-map',{itemId:design},design);
check('template-fill',{text:{Title:'New'},name:'Filled'});
check('localization',{name:'HE',text:{Title:'שלום'},locale:'he'});
check('text-overflow',{maxWidth:2});
check('render-variations',{variants:[{name:'Render 1',text:{Title:'Test'},output:directory+'/test.mov'}],dryRun:true});
const mogrt=copy('MOGRT');
check('mogrt-builder',{name:'TestMogrt',controls:[{layer:'Title',label:'Edit Title'}]},mogrt);
run('fixture/save',{path:fixture.path});
assert.ok(check('mogrt-builder',{outputFolder:directory},mogrt).bytes>0);
assert.equal(check('find-layers',{type:'text'}).matches.length,3);
assert.ok(check('property-search',{query:'opacity',limit:1}).matches.length);
for(const name of ['preview-frame','contact-sheet']){
    const preview=check(name,{maxWidth:320,count:4,time:0.45},batch);
    const png=fs.readFileSync(preview.path);
    assert.equal(png.readUInt32BE(16),name==='preview-frame'?320:640);
    assert.ok(png.length>1000);
}
