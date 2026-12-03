import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
process.env.JWT_SECRET='test-secret';
const {signToken}=await import('../src/auth.js');
test('signToken puts identity and role into a short-lived JWT',()=>{const token=signToken({_id:{toString:()=> 'abc123'},role:'USER'});const body=jwt.verify(token,process.env.JWT_SECRET);assert.equal(body.sub,'abc123');assert.equal(body.role,'USER');assert.ok(body.exp>body.iat)});
