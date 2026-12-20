import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {editions, editionUrl, portfolioDomain} from '../src/editions.js'

const {rewrites, headers} = JSON.parse(readFileSync('vercel.json','utf8'))
const match = host => rule => !rule.has || rule.has[0].value === host

test('the main address and preview fallback load Arcade without a noindex header', () => {
  const primary = rewrites.find(match(portfolioDomain))
  assert.equal(primary.has[0].value, portfolioDomain)
  assert.equal(primary.destination, '/editions/arcade/index.html')
  assert.equal(rewrites.find(match('preview.vercel.app')).destination, '/editions/arcade/index.html')
  assert.equal(headers.some(match(portfolioDomain)),false)
  assert.ok(rewrites.every(r => r.source === '/'))
  assert.equal(rewrites.at(-1).has,undefined)
})

for(const {id} of editions){
  test(id + ' has a reachable entry, separate local link and production search policy', () => {
    const host = id+'.'+portfolioDomain
    const path = rewrites.find(match(host)).destination
    assert.equal(path,editionUrl(id,'localhost'))
    assert.equal(path,editionUrl(id,'preview.vercel.app'))
    assert.equal(editionUrl(id,portfolioDomain),'https://'+host+'/')
    assert.deepEqual(headers.find(match(host)).headers,[{key:'X-Robots-Tag',value:'noindex'}])
    const html = readFileSync('.'+path,'utf8')
    assert.ok(html.includes('data-edition="'+id+'"'))
    if(id!=='base'){
      for(const section of ['education','experience','projects','contact']){
        assert.ok(html.includes('href="#'+section+'"'))
      }
    }
  })
}
