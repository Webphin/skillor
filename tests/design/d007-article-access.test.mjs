import test from 'node:test'
import assert from 'node:assert/strict'
import {eligiblePublishedAsset} from '../../shared/site/article-access.ts'
import pkg from '../../content/development/d005-content.json' with {type:'json'}

const article=pkg.articles[0]
test('D007 backend asset eligibility rejects unpublished and malformed records',()=>{
 const base={...article,publication:'published',visibility:'development'}
 assert.equal(eligiblePublishedAsset(base),true)
 assert.equal(eligiblePublishedAsset({...base,publication:'draft'}),false)
 assert.equal(eligiblePublishedAsset({...base,publication:'archived'}),false)
 assert.equal(eligiblePublishedAsset({...base,visibility:'private'}),false)
 assert.equal(eligiblePublishedAsset({...base,publicId:'not-a-uuid'}),false)
 assert.equal(eligiblePublishedAsset({...base,slug:'invalid slug'}),false)
 assert.equal(eligiblePublishedAsset(null),false)
})
