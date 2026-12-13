const test=require('node:test'), assert=require('node:assert/strict');
const vm=require('node:vm'), fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../skills/after-effects/scripts/'+name+'.jsx','utf8')
    .replace(/^#include "(.+).jsx".*$/gm,(_,path)=>source(path));
function inspect(script, args) {
    class CompItem {}
    let visits=0, result;
    const comp=Object.assign(new CompItem(),{name:'Main',numLayers:100,duration:2,frameDuration:0.04,
        layer(i){visits++;return {index:i,id:i,name:'Title '+i,matchName:'ADBE Text Layer',
            numProperties:1,property(key){if(key==='ADBE Transform Group'||key===1)return {matchName:'ADBE Transform Group',numProperties:1,property(){
                return {name:'Opacity',matchName:'ADBE Opacity',propertyType:1,numKeys:3};
            }};return null;}
        }}
    });
    const ctx=vm.createContext({app:{project:{activeItem:comp}},CompItem,PropertyType:{PROPERTY:1}});
    vm.runInContext(source(script),Object.assign(ctx,{        File:function(path){this.exists=true;this.open=()=>true;this.close=()=>true;
            this.read=()=>JSON.stringify(args);this.write=text=>result=JSON.parse(text);},
        $:{global:{}}
    }));
    return {result,visits};
}
test('find-layers scans only as far as needed',()=>{
    const {visits,result}=inspect('find-layers',{type:'text',nameContains:'title 1',limit:2});
    assert.equal(visits,10);assert.equal(result.nextOffset,10);
});
test('property-search includes named transform groups and limits results',()=>{
    const {result}=inspect('property-search',{query:'opacity',limit:1});
    assert.equal(result.matches.length,1);
    assert.equal(result.matches[0].matchName,'ADBE Opacity');
});
test('frame count is bounded before rendering',()=>{
    assert.match(inspect('contact-sheet',{count:100}).result.error,/count/);
});
test('diff reports changed, added and deleted items with a shared result cap',()=>{
    const ctx=vm.createContext({ObjC:{import(){}}});
    vm.runInContext(fs.readFileSync(__dirname+'/../skills/after-effects/scripts/lib/bridge.js','utf8'),ctx);
    const r=ctx.changes({a:['old'],b:['gone']},{a:['new'],c:['added']},2);
    assert.equal(r.total,3);
    assert.equal(r.changes.length,2);
});
test('AE 26 returns transform both by index and name',()=>{
    assert.equal(inspect('property-search',{layerId:1,query:'opacity'}).result.matches.length,1);
});
