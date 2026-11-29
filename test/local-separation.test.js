import test from 'node:test';
import assert from 'node:assert/strict';
import {separateCustomers} from '../src/local-separation.js';
import {makeNavigation} from '../src/navigation.js';

test('customer positions separate in a wide aisle and stay in bounds near a wall',()=>{
 const points=[{id:1,x:2,z:1,heading:0},{id:2,x:2,z:1,heading:Math.PI}];
 const floor=depth=>({boundary:[[0,0],[5,0],[5,depth],[0,depth]],obstacles:[]});
 const wide=separateCustomers(points,[],makeNavigation(floor(3),[]).canShift,.65);
 assert.ok(Math.hypot(wide[0].x-wide[1].x,wide[0].z-wide[1].z)>=.65-1e-9);
 const narrow=separateCustomers(points,[],makeNavigation(floor(2),[]).canShift,3);
 assert.ok(narrow.every(p=>p.z>=.22&&p.z<=1.78));
});
