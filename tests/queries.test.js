const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const dir = __dirname + '/../skills/after-effects/scripts/';
const read = name => fs.readFileSync(dir + name + '.jsx', 'utf8');

function run(script, args, size = 100, selected = true) {
  class CompItem {}
  class AVLayer {}
  let visits = 0, walks = 0, result;
  const layers = Array.from({length:size}, (_, i) => ({
    index:i+1, name:'Card '+(i+1), matchName:'ADBE Text Layer', locked:false,
    enabled:true, shy:false, solo:false, inPoint:0, outPoint:5, startTime:0, label:1,
    property(key){
      walks++;
      if (key === 'ADBE Transform Group') return {
        property(name) {
          return {name, matchName:name, numKeys:50, value:80,
            keyTime(){ throw Error('unexpected key access'); }};
        }
      };
      return null;
    }, numProperties:0
  }));
  const comp = Object.assign(new CompItem(), {
    name:'Main', numLayers:size, selectedLayers:selected ? layers : [], selectedProperties:[],
    layer(i){ visits++; return layers[i-1]; }
  });
  const project = {
    itemByID(id){return id===42 ? comp : null;}, activeItem:comp, numItems:size, rootFolder:{numItems:0},
    item(i) {
      visits++;
      return Object.assign(new CompItem(), {name:'Scene '+i, id:i, parentFolder:this.rootFolder});
    }
  };
  const context = vm.createContext({
    CompItem, AVLayer, TextLayer:class {}, FootageItem:class {}, FolderItem:class {},
    app:{project,beginUndoGroup(){},endUndoGroup(){}}, PropertyType:{PROPERTY:1}
  });
  vm.runInContext(read('lib/utils'),context);
  context.readArgs = () => args;
  context.writeResult = r => result = JSON.parse(JSON.stringify(r));
  vm.runInContext(read(script).replace(/^#include.*$/gm,''),context);
  return {result, visits, walks, layers};
}

test('compact pages skip property traversal and unrequested layers', () => {
  const page = run('comp-detail',{compact:true,offset:20,limit:5});
  assert.equal(page.visits,5);
  assert.equal(page.walks,0);
  assert.equal(page.result.nextOffset,25);
  assert.deepEqual(page.result.layers[0],{name:'Card 21',index:21,type:'text'});
  assert.equal(run('comp-detail',{compact:true,offset:99}).result.nextOffset,null);
  assert.equal(run('comp-detail',{}).walks,100);
});
test('invalid page bounds fail before traversal',()=>{
  for(const args of [{limit:0},{offset:-1},{limit:1.5},{offset:'1'}])
    assert.ok(run('comp-detail',args).result.error);
});
test('selection summary keeps totals and legacy output stays complete',()=>{
  const r = run('active-state',{limit:3}).result;
  assert.equal(r.selectedLayers.length,3);
  assert.equal(r.selectedLayerCount,100);
  assert.equal(run('active-state',{}).result.selectedLayers.length,100);
});
test('rename preview and apply agree, including zero',()=>{
  const args = {mode:'sequence',start:0,base:'Title'};
  const preview = run('batch-rename',{...args,dryRun:true});
  assert.equal(preview.layers[0].name,'Card 1');
  assert.equal(preview.result.renamed[0].new,'Title 0');
  assert.deepEqual(run('batch-rename',args).result.renamed,preview.result.renamed);
});
test('entry instructions fit in 6 KiB and link to existing resources',()=>{
  const skill = fs.readFileSync(dir+'../SKILL.md','utf8');
  assert.ok(Buffer.byteLength(skill)<6144);
  for(const [,file] of skill.matchAll(/\]\(([^)]+)\)/g)) assert.ok(fs.existsSync(dir+'../'+file),file);
});
test('selected-only rename never falls back to all',()=>{
  const r = run('batch-rename',{mode:'prefix',prefix:'X',selectedOnly:true},3,false);
  assert.ok(r.result.error);
  assert.equal(r.visits,0);
});
test('project search resumes after last returned item without scanning ahead',()=>{
  const args = {mode:'search',type:'comp',nameContains:'SCENE 1',limit:2};
  const first = run('project-overview',args);
  assert.equal(first.visits,10);
  assert.deepEqual(first.result.items.map(i=>i.id),[1,10]);
  const second = run('project-overview',{...args,offset:first.result.nextOffset});
  assert.deepEqual(second.result.items.map(i=>i.id),[11,12]);
});
test('summary collects comp details and footage counts in one project pass',()=>{
  const r = run('project-overview',{});
  assert.equal(r.visits,100);
  assert.equal(r.result.summary.compositions,100);
  assert.equal(r.result.compositions.length,100);
});
test('sequence advances past a name that already matches',()=>{
  const r = run('batch-rename',{mode:'sequence',base:'Card'});
  assert.equal(r.result.count,0);
});
test('a mistyped preview flag cannot apply a rename',()=>{
  const r = run('batch-rename',{mode:'prefix',prefix:'X',dryRun:'true'});
  assert.ok(r.result.error);
  assert.equal(r.layers[0].name,'Card 1');
});
test('only requested transform is read, with counts but no keys',()=>{
  const r = run('layer-detail',{compId:42,layerNames:['Card 1'],transformOnly:['ADBE Opacity'],includeKeys:false});
  assert.equal(r.walks,1);
  const transform = r.result.layers[0].transform;
  assert.deepEqual(Object.keys(transform),['ADBE Opacity']);
  assert.equal(transform['ADBE Opacity'].numKeys,50);
  assert.equal(transform['ADBE Opacity'].keyframes,undefined);
});
test('stale comp IDs do not fall back to the active comp',()=>{
  for(const script of ['layer-detail','comp-detail'])
    assert.ok(run(script,{compId:43,compact:true}).result.error);
});
