import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, paddedScore, overlaps } from '../src/levels.js';

test('levels provide every playable object type',()=>{for(const level of LEVELS){assert.ok(level.platforms.length);assert.ok(level.ladders.length);assert.ok(level.eggs.length);assert.ok(level.hens.length)}});
test('scores are rendered as six digits',()=>{assert.equal(paddedScore(250),'000250');assert.equal(paddedScore(-2),'000000')});
test('collision respects padding',()=>{assert.equal(overlaps({x:0,y:0,w:10,h:10},{x:9,y:2,w:4,h:4}),true);assert.equal(overlaps({x:0,y:0,w:10,h:10},{x:11,y:2,w:4,h:4}),false)});
