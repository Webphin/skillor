import test from 'node:test'
import assert from 'node:assert/strict'
import {validatePractice,practiceView,checkPractice} from '../../server/services/lesson-practice.ts'
const choices=[{id:'a',label:'25%'},{id:'b',label:'20%'},{id:'c',label:'10%'}]
const examples=[{id:'group',stimulus:'Revenue increased from 200 to 250.',questions:[
 {id:'single',kind:'single',prompt:'Percentage growth?',choices,correct:'a',explanation:'50 / 200 × 100 = 25%.'},
 {id:'multiple',kind:'multiple',prompt:'Choose two options.',choices,correct:['a','b'],explanation:'These two are correct.'},
 {id:'number',kind:'numeric',prompt:'Difference?',correct:50,explanation:'250 − 200 = 50.'}
]}]
const allowed={authenticated:true,lessonAuthorized:true}
test('practice requires verified access even for open lessons',()=>{
 for(const access of [{authenticated:false,lessonAuthorized:true},{authenticated:true,lessonAuthorized:false},{authenticated:false,lessonAuthorized:false}]){
  assert.deepEqual(practiceView(examples,access),{status:'restricted'})
  assert.deepEqual(checkPractice(examples,'single','a',access),{status:'restricted'})
 }
})
test('practice presentation discloses no correct answers or explanations',()=>{
 const view=practiceView(examples,allowed)
 assert.equal(view.status,'ready')
 for(const question of view.groups[0].questions){assert.equal('correct' in question,false);assert.equal('explanation' in question,false)}
 assert.equal(view.groups[0].stimulus,examples[0].stimulus)
})
test('single, multiple and exact numerical answers return immediate feedback only',()=>{
 assert.equal(checkPractice(examples,'single','a',allowed).correct,true)
 assert.equal(checkPractice(examples,'single','b',allowed).correct,false)
 assert.equal(checkPractice(examples,'multiple',['b','a'],allowed).correct,true)
 assert.equal(checkPractice(examples,'multiple',['a'],allowed).correct,false)
 assert.equal(checkPractice(examples,'number',50,allowed).correct,true)
 assert.equal(checkPractice(examples,'number',49,allowed).correct,false)
 assert.equal(checkPractice(examples,'single','a',allowed).explanation,examples[0].questions[0].explanation)
})
test('unrecognized questions and malformed answers fail without leaking answers',()=>{
 assert.deepEqual(checkPractice(examples,'missing','a',allowed),{status:'not-found'})
 for(const [id,answer] of [['single','unknown'],['multiple',['a','a']],['multiple',['unknown']],['number','50'],['number',Infinity]])assert.deepEqual(checkPractice(examples,id,answer,allowed),{status:'invalid-answer'})
 assert.throws(()=>validatePractice([{...examples[0],questions:[{...examples[0].questions[0],correct:'unknown'}]}]),/correct choice/)
 assert.throws(()=>validatePractice([{...examples[0],questions:[examples[0].questions[0],examples[0].questions[0]]}]),/question/)
})
