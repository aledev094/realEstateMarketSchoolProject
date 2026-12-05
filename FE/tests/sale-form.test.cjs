const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '..', 'js', name), 'utf8');

test('multipart posting preserves zero rooms, coordinates and both price modes', async () => {
  let submitted;
  const ctx = vm.createContext({window:{},FormData,localStorage:{getItem:()=> 'session'},
    fetch:async (url,options)=>{submitted=options.body;return {ok:true,json:async()=>({id:'saved'})};}});
  vm.runInContext(source('api.js'),ctx);
  for (const mode of ['TOTAL','PER_SQM']) {
    await ctx.apiCreateProperty({title:'Đất nền',propertyType:'Đất nền dự án',pricingMethod:mode,
      price:25000000,priceType:'FIXED',area:100,frontageWidth:5,bedrooms:0,bathrooms:2,
      latitude:16.01,longitude:108.21,city:'Đà Nẵng',district:'Cẩm Lệ',ward:'Hòa Xuân',street:'Đường A'},[],[],'owner');
    assert.equal(submitted.get('bedrooms'),'0');
    assert.equal(submitted.get('bathrooms'),'2');
    assert.equal(submitted.get('pricingMethod'),mode);
    assert.equal(submitted.get('price'),'25000000');
    assert.equal(submitted.get('priceType'),'FIXED');
    assert.equal(submitted.get('longitude'),'108.21');
  }
});

test('search applies room counts and the total price received from the database', () => {
  const controls={minPrice:{value:'2'},maxPrice:{value:'3'},minArea:{value:'90'},maxArea:{value:'110'}};
  const document={addEventListener(){},getElementById:id=>controls[id]||null,
    querySelector:s=>({value:s.includes('bathrooms')?'2':'3'}),querySelectorAll:()=>[]};
  const ctx=vm.createContext({window:{},document,console});
  vm.runInContext(source('search.js'),ctx);
  vm.runInContext(`renderSearchResults=items=>{globalThis.matched=items.map(p=>p.id)};
    allSearchListings=[
      {id:'match',title:'Đất',locationStr:'Đà Nẵng',type:'dat-nen-du-an',priceNum:2.5,area:100,bedrooms:3,bathrooms:2},
      {id:'too-expensive',title:'Đất',locationStr:'Đà Nẵng',priceNum:4,area:100,bedrooms:3,bathrooms:2},
      {id:'not-enough-rooms',title:'Nhà',locationStr:'Đà Nẵng',priceNum:2.5,area:100,bedrooms:2,bathrooms:2},
      {id:'unknown-rooms',title:'Đất',locationStr:'Đà Nẵng',priceNum:2.5,area:100}];
    applySearchFilters({types:[]});`,ctx);
  assert.deepEqual(Array.from(ctx.matched),['match']);
  assert.equal(ctx.normalizePropertyTypeKey('Đất nền dự án'),'dat-nen-du-an');
});
