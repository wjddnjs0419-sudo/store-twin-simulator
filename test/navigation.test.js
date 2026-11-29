import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNavigation} from '../src/navigation.js';
test('route detours around inflated obstacles and reports a disconnected floor',()=>{
 const boundary=[[0,0],[8,0],[8,6],[0,6]];
 const from={x:1,z:3},to={x:7,z:3};
 const wall={x:4,z:3,width:1,depth:2};
 const nav=makeNavigation({boundary,obstacles:[wall]},[]);
 const route=nav.route(from,to);
 assert.ok(route.length>24);
 assert.ok(route.every(p=>Math.abs(p.x-4)>.72||Math.abs(p.z-3)>1.22));
 assert.deepEqual(makeNavigation({boundary,obstacles:[{...wall,depth:6}]},[]).route(from,to),[]);
});

test('tall fixtures obscure displays, low fixtures allow eye-level line of sight',()=>{
 const boundary=[[0,0],[8,0],[8,6],[0,6]];
 const from={x:4,z:1},to={x:4,z:5,id:'display'};
 const rack={id:'middle',x:4,z:3,width:1,depth:2,rotation:0,bays:1};
 const architecture={boundary,obstacles:[]};
 assert.equal(makeNavigation(architecture,[{...rack,type:'High T-Grid'}]).canSee(from,to),false);
 assert.equal(makeNavigation(architecture,[{...rack,type:'Low Grid'}]).canSee(from,to),true);
});

test('A-star returns shortest grid distance around an impassable rectangle',()=>{
 const boundary=[[0,0],[10,0],[10,9],[0,9]];
 const nav=makeNavigation({boundary,obstacles:[{x:5.5,z:4.5,width:1,depth:3}]},[],{step:1,radius:0});
 const path=nav.route({x:2.5,z:4.5},{x:8.5,z:4.5});
 // Six horizontal steps and three vertical steps on each side of the inflated obstacle.
 assert.equal(path.length,13);
 assert.ok(path.slice(1).every((p,i)=>Math.abs(p.x-path[i].x)+Math.abs(p.z-path[i].z)===1));
});

test('a blocked door cannot snap through its obstruction to open floor',()=>{
 const boundary=[[0,0],[8,0],[8,6],[0,6]];
 const entrances=[{x:.1,z:3},{x:7.9,z:3}];
 const architecture={boundary,entrances,obstacles:[{x:.4,z:3,width:.8,depth:1.8}]};
 const nav=makeNavigation(architecture,[]);
 assert.deepEqual(nav.blockedEntrances,[1]);
 assert.deepEqual(nav.route(...entrances),[]);
 assert.ok(makeNavigation({...architecture,obstacles:[]},[]).route(...entrances).length>2);
});

test('cover panels obscure sight across a bay without changing walking clearance',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[]};
 const from={x:3.9,z:1},to={x:3.9,z:5};
 const run={id:'r',type:'High T-Grid',x:4,z:3,width:2,depth:.4,rotation:0,bays:1,merchandising:[]};
 const open=makeNavigation(architecture,[{...run,covered:false}]);
 const covered=makeNavigation(architecture,[{...run,covered:true}]);
 assert.equal(open.canSee(from,to),true);
 assert.equal(covered.canSee(from,to),false);
 assert.deepEqual(covered.route(from,to),open.route(from,to));
});

test('a partial obstruction leaves the remaining entrance span usable',()=>{
 const boundary=[[0,0],[8,0],[8,6],[0,6]];
 const entrances=[{x:.1,z:3,span:[{x:.1,z:1},{x:.1,z:5}]},{x:7.9,z:3}];
 const nav=makeNavigation({boundary,entrances,obstacles:[{x:.4,z:3,width:.8,depth:1.8}]},[]);
 assert.deepEqual(nav.blockedEntrances,[]);
 assert.ok(nav.entranceApproaches[0].length>1&&nav.entranceApproaches[0].length<nav.entranceSampleCounts[0]);
 assert.ok(nav.entranceApproaches[0].every(point=>nav.route(point,entrances[1]).length>2));
});

test('planned shelf and product overhang reduce navigable clearance',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[]};
 const run={id:'r',type:'Low Grid',zone:'Running',x:4,z:3,width:1,depth:.3,bays:1,faces:1,rotation:0};
 const stocked={...run,familyRanges:[{face:1,from:0,to:1,name:'Men’s shoes',source:'PDF'}]};
 const from={x:3,z:3.45},to={x:5,z:3.45};
 assert.equal(makeNavigation(architecture,[run]).canShift(from,to),true);
 assert.equal(makeNavigation(architecture,[stocked]).canShift(from,to),false);
});

test('entrance flood fill identifies a clear floor region isolated by fixtures',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],entrances:[{x:.1,z:2},{x:.1,z:4}],
  obstacles:[{x:4,z:3,width:1,depth:6}]};
 const isolated=makeNavigation(architecture,[]).inaccessibleFloor();
 assert.ok(isolated.cells.length>0);
 assert.ok(isolated.cells.every(cell=>cell.x>4.5));
 assert.deepEqual(makeNavigation({...architecture,obstacles:[]},[]).inaccessibleFloor().cells,[]);
});
