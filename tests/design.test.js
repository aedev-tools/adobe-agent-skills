const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname,'../skills/after-effects/scripts');

function prop(value) {
  return { value, numKeys:0, canSetExpression:true,
    setValue(v){this.value=v;},
    setValuesAtTimes(t,v){this.times=t;this.values=v;this.numKeys=t.length;}
  };
}
function layer(name,x=100) {
  const props = {
    'ADBE Position':prop([x,20]), 'ADBE Scale':prop([100,100]),
    'ADBE Anchor Point':prop([5,0]), 'ADBE Rotate Z':prop(0),
    'ADBE Opacity':prop(100), 'ADBE Text Document':prop({applyFill:true,fillColor:[1,1,1]})
  };
  const group = {property:key=>props[key]};
  return {name,props,inPoint:0,outPoint:4,matchName:'ADBE Text Layer',
    property:key=>/Group|Text Properties/.test(key)?group:null,
    sourceRectAtTime(){return {left:-5,top:0,width:40,height:20};}};
}
function run(name,args,layers=[layer('A')]) {
  class CompItem {}
  const comp=Object.assign(new CompItem(),{
    name:'Master',width:400,height:200,time:0,duration:4,frameRate:25,pixelAspect:1,
    selectedLayers:layers,numLayers:layers.length,
    layer:i=>typeof i==='string'?layers.find(l=>l.name===i):layers[i-1]
  });
  let result,depth=0,opened=0;
  const app={project:{activeItem:comp},beginUndoGroup(){depth++;opened++;},endUndoGroup(){depth--;}};
  const ctx=vm.createContext({app,CompItem});
  const load=p=>fs.readFileSync(path.join(base,p+'.jsx'),'utf8');
  vm.runInContext(load('lib/utils'),ctx);
  ctx.readArgs=()=>args;
  ctx.writeResult=r=>result=JSON.parse(JSON.stringify(r));
  vm.runInContext(load(name).replace(/^#include "([^"]+).jsx"/gm,(_,file)=>file.includes('design')?load(file):''),ctx);
  assert.equal(depth,0);
  return {result,layers,opened};
}
test('grid places visible centers in cells, including off-center anchor',()=>{
  const {result,layers}=run('grid-layout',{columns:2},[layer('A'),layer('B')]);
  assert.equal(result.success,true);
  assert.equal(layers[0].props['ADBE Position'].value[0],90);
  assert.equal(layers[1].props['ADBE Position'].value[0],290);
});
test('distribution uses spatial order, preserving endpoints',()=>{
  const a=layer('A',100), b=layer('B',15), c=layer('C',25);
  run('align-distribute',{mode:'distribute-x'},[a,b,c]);
  assert.equal(c.props['ADBE Position'].value[0],57.5);
});
test('preflight rejects a later unsafe layer before the first edit',()=>{
  const b=layer('B'); b.props['ADBE Position'].numKeys=1;
  const {result,opened}=run('align-distribute',{mode:'center-x'},[layer('A'),b]);
  assert.ok(result.error);
  assert.equal(opened,0);
});
test('reject ambiguous or empty targets',()=>{
  assert.ok(run('auto-background',{layerNames:['A']},[layer('A'),layer('A')]).result.error);
  assert.ok(run('text-animator',{unit:'lines'},[]).result.error);
});
test('preview never opens undo groups or writes properties',()=>{
  for (const [name,args] of Object.entries({
    'responsive-layout':{width:1080,height:1920},
    'text-animator':{unit:'words'},'auto-background':{padding:10},
    'controller-builder':{property:'opacity'},'grid-layout':{columns:1}
  })) {
    const {result,opened}=run(name,{...args,dryRun:true});
    assert.equal(result.success,true,name+JSON.stringify(result));
    assert.equal(opened,0);
  }
});
test('motion paths use one batch and loop expressions require keys',()=>{
  const l=layer('A'), p=l.props['ADBE Position'];
  assert.ok(run('loop-builder',{property:'position'},[l]).result.error);
  run('motion-path',{points:[[0,0],[1,2],[4,5]],duration:2},[l]);
  assert.equal(JSON.stringify(p.times),'[0,1,2]');
  run('loop-builder',{property:'position',type:'cycle'},[l]);
  assert.match(p.expression,/loopOut/);
  assert.ok(run('loop-builder',{property:'position'},[l]).result.error);
});
test('text color replacement needs an exact RGB match by default',()=>{
  const l=layer('A'), doc=l.props['ADBE Text Document'].value;
  run('color-replace',{from:'#ffff00',to:'#000'},[l]);
  assert.equal(doc.fillColor[0],1);
  run('color-replace',{from:'#ffffff',to:'#000'},[l]);
  assert.equal(doc.fillColor[0],0);
});
test('color controller needs an explicit starting color',()=>{
  const args={property:'color',dryRun:true};
  assert.ok(run('controller-builder',args).result.error);
  assert.equal(run('controller-builder',{...args,color:'#ffeeaa'}).result.success,true);
});
test('project color replacement refuses to run without explicit confirmation',()=>{
  const args={from:'#ffffff',to:'#000',scope:'project'};
  assert.ok(run('color-replace',args).result.error);
  assert.equal(run('color-replace',{...args,dryRun:true}).result.success,true);
});
test('mixed text colors are left intact',()=>{
  const l=layer('A'), doc=l.props['ADBE Text Document'].value;
  doc.text='ab';
  doc.characterRange=()=>({fillColor:undefined});
  run('color-replace',{from:'#fff',to:'#222'},[l]);
  assert.equal(doc.fillColor[0],1);
});
