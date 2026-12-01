const test=require('node:test'),assert=require('node:assert');const {post}=require('./engine');
test('rejects unbalanced entry',()=>assert.rejects(post({voucherType:'x',lines:[{account:'a',debit:100},{account:'b',credit:90}]}),/Unbalanced/));
test('rejects empty entry',()=>assert.rejects(post({voucherType:'x',lines:[]}),/Unbalanced/));
