const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const root = __dirname + '/../skills/after-effects/scripts/';
function load(path) {
    return fs.readFileSync(root + path, 'utf8').replace(/^#include "([^"]+)"/gm, (_, name) => load(name));
}

function run(script, args, setup = () => {}) {
    let begins = 0, ends = 0, result;
    class CompItem {}
    function prop(value, propertyValueType = 'OneD') {
        return {
            numKeys: 0, value, propertyValueType, canVaryOverTime:true,
            propertyType:1,selectedKeys:[],keyValue(){return this.value;},
            keyInInterpolationType(){return "BEZIER"}, keyOutInterpolationType(){return "BEZIER"},
            keyInTemporalEase(){return [{speed:42}]}, keyOutTemporalEase(){return [{speed:73}]},
            setValue(v) { this.value = v; },
            setValuesAtTimes(times, values) {
                this.times = Array.from(times);
                this.values = JSON.parse(JSON.stringify(values));
                this.numKeys = times.length;
            },
            nearestKeyIndex(t) { return this.times.indexOf(t) + 1; },
            setTemporalEaseAtKey(index, a, b) { this.ease = [index, a.length, (b || a).length];
                this.outSpeed = (b || a)[0].speed;
                this.calls = (this.calls || 0) + 1; },
            setInterpolationTypeAtKey(index, a, b) { this.interp = [index, a, b]; }
        };
    }
    function layer(index) {
        const props = {'ADBE Opacity':prop(100), 'ADBE Position':prop([10,20],'TwoD_SPATIAL'),
            'ADBE Scale':prop([100,100],'TwoD'), 'ADBE Rotate Z':prop(0)};
        const effects = {
            list:[], get numProperties(){return this.list.length;},
            canAddProperty: name => name === 'ADBE Slider Control',
            addProperty(matchName) {
                const slider = prop(0);
                const effect = { matchName, slider,
                    property: name => name === 'ADBE Slider Control-0001' ? slider : null,
                    remove: () => this.list.pop()
                };
                this.list.push(effect);
                return effect;
            },
            property(i) { return this.list[i-1]; }
        };
        return {index, name:'L'+index, matchName:'ADBE Text Layer', inPoint:0, outPoint:3, startTime:0,
            effects, props, property: k => k === 'ADBE Effect Parade' ? effects : {property:name => props[name]}};
    }
    const layers = [layer(1),layer(2),layer(3)];
    const comp = Object.assign(new CompItem(),{id:7,name:'Main',selectedLayers:[layers[1],layers[0]], frameDuration:1/25,
        layer:i=>layers[i-1],numLayers:layers.length});
    const project = {activeItem:comp, itemByID:id=>id===7 ? comp : null, item:()=>comp, numItems:1};
    setup(layers,comp,project);
    const context = vm.createContext({app:{project,beginUndoGroup(){begins++;},endUndoGroup(){ends++;}},
        CompItem, PropertyType:{PROPERTY:1}, KeyframeEase:class {constructor(speed){this.speed=speed;}}, PropertyValueType:{TwoD:'TwoD',ThreeD:'ThreeD'},
        KeyframeInterpolationType:{LINEAR:'LINEAR',BEZIER:'BEZIER'},
        readArgs:()=>args, writeResult:r=>result=JSON.parse(JSON.stringify(r))});
    vm.runInContext(load(script+'.jsx')
        .replace('function readArgs()', 'function fixtureArgs()')
        .replace('function writeResult(obj)', 'function fixtureResult(obj)'), context);
    return {result,layers,begins,ends};
}
const intro = {op:'animate-in',duration:0.6,offsetY:80,opacity:[0,100],ease:'smooth'};
const example = {target:{type:'text'},actions:[intro,{op:'stagger',frames:3}],return:'summary'};

test('one call animates and staggers in timeline order in one undo group',()=>{
    const {result,layers,begins,ends}=run('batch-execute',example);
    assert.equal(result.modified,3,JSON.stringify(result));
    assert.deepEqual([begins,ends],[1,1]);
    assert.equal(layers[2].startTime,0.24);
    const pos=layers[0].props['ADBE Position'];
    assert.deepEqual(pos.values,[[10,100],[10,20]]);
    assert.deepEqual(pos.ease,[2,1,1]);
});
test('dry run plans without edits and skips locked layers',()=>{
    const {result,layers,begins}=run('batch-execute',{...example,dryRun:true},l=>l[0].locked=true);
    assert.equal(result.skipped,1);
    assert.equal(result.modified,0);
    assert.equal(result.wouldModify,2);
    assert.equal(begins,0);
    assert.equal(layers[2].startTime,0);
    assert.equal(layers[1].props['ADBE Position'].numKeys,0);
});
test('invalid actions or late conflicts fail before any write',()=>{
    for (const actions of [[intro,{op:'oops'}],[intro,{op:'stagger',frames:1.5}],
            [{op:'transform',values:{rotation:33}},intro]]) {
        const {result,begins} = run('batch-execute',{actions},l=>l[1].props['ADBE Opacity'].numKeys=1);
        assert.ok(result.error); assert.equal(begins,0);
    }
});
test('empty, ambiguous and misspelled scopes fail closed',()=>{
    for(const options of [{},{target:{name:'L1'}},{target:{names:['L1']}},{target:{indices:[0]}},
        {target:{all:true},compId:999},{target:{type:'text'},dryRun:'true'}]) {
        const {result,begins}=run('stagger',{frames:5,...options},(l,c)=>{l[1].name='L1';c.selectedLayers=[];});
        assert.ok(result.error,JSON.stringify(options)); assert.equal(begins,0);
    }
});
test('transform, stagger, keyframes and in-out shortcuts',()=>{
    const x=run('batch-transform',{target:{names:['L2']},values:{rotation:22,opacity:0}});
    assert.equal(x.layers[1].props['ADBE Rotate Z'].value,22);
    assert.equal(x.layers[1].props['ADBE Opacity'].value,0);
    assert.equal(x.layers[0].props['ADBE Opacity'].value,100);
    assert.equal(run('stagger',{frames:2}).layers[1].startTime,0.08);
    const k=run('batch-keyframes',{property:'scale',keys:[[0,[50,50]],[1,[100,100]]],ease:'smooth'});
    assert.deepEqual(k.layers[1].props['ADBE Scale'].ease,[2,2,2]);
    const a=run('animate-in-out',{duration:0.5});
    assert.deepEqual(a.layers[1].props['ADBE Opacity'].times,[0,.5,2.5,3]);
});
test('effects add and update, invalid new parameters remove only the new effect',()=>{
    const effect={matchName:'ADBE Slider Control',params:{'ADBE Slider Control-0001':42}};
    const added=run('batch-effects',{effects:[effect]});
    assert.equal(added.layers[1].effects.list[0].slider.value,42);
    const updated=run('batch-effects',{effects:[{...effect,index:1}]},l=>l.forEach(x=>x.effects.addProperty(effect.matchName)));
    assert.equal(updated.layers[0].effects.list.length,1);
    assert.equal(updated.layers[0].effects.list[0].slider.value,42);
    const bad=run('batch-effects',{effects:[{...effect,params:{bad:1}}]});
    assert.ok(bad.result.error);
    assert.equal(bad.layers[0].effects.list.length+bad.layers[1].effects.list.length,0);
});
test('runtime failures close undo group, report partial progress and stop',()=>{
    const r=run('batch-transform',{target:{all:true},values:{rotation:30}},l=>{
        l[1].props['ADBE Rotate Z'].setValue=()=>{throw Error('host failure');};
    });
    assert.match(r.result.error,/host failure/);
    assert.equal(r.result.modified,1);
    assert.equal(r.result.partial,true);
    assert.equal(r.ends,1);
    assert.equal(r.layers[2].props['ADBE Rotate Z'].value,0);
});

function preset(args, type='TwoD_SPATIAL') {
    const runPreset = run('easing-presets', args, (l,c)=>{
        const prop = l[0].props['ADBE Position'];
        prop.numKeys = 1;
        prop.propertyValueType = type;
        c.selectedProperties = [prop];
    });
    assert.ok(runPreset.result.success,JSON.stringify(runPreset.result));
    return runPreset.layers[0].props['ADBE Position'];
}
test('easing uses one handle per spatial key and one call for both sides',()=>{
    const p = preset({preset:'smooth'});
    assert.deepEqual(p.ease,[1,1,1]);
    assert.equal(p.calls,1);
    assert.deepEqual(preset({preset:'smooth'},'TwoD').ease,[1,2,2]);
});
test('one-sided easing preserves the other side and linear sets interpolation',()=>{
    assert.equal(preset({preset:'smooth-in'}).outSpeed,73);
    assert.deepEqual(preset({preset:'linear'}).interp,[1,'LINEAR','LINEAR']);
});
test('flat AE layers may expose a hidden third coordinate',()=>{
    const padded = l => l.forEach(layer=>{
        layer.threeDLayer=false;
        layer.props['ADBE Position'].value=[10,20,0];
        layer.props['ADBE Scale'].value=[100,100,100];
    });
    const t=run('batch-transform',{values:{position:[100,120],scale:[60,70]}},padded);
    assert.equal(t.result.success,true,JSON.stringify(t.result));
    assert.deepEqual(Array.from(t.layers[0].props['ADBE Position'].value),[100,120,0]);
    assert.deepEqual(Array.from(t.layers[0].props['ADBE Scale'].value),[60,70,100]);
    const k=run('batch-keyframes',{property:'position',keys:[[0,[50,50]],[1,[100,100]]]},padded);
    assert.deepEqual(k.layers[1].props['ADBE Position'].values,[[50,50,0],[100,100,0]]);
    const bad=run('batch-transform',{values:{position:[100,120]}},l=>{
        padded(l);l[1].threeDLayer=true;
    });
    assert.ok(bad.result.error);assert.equal(bad.begins,0);
});
