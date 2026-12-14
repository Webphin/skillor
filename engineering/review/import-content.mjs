// D005 isolated reference schema. D012 owns the final production migration.
import {readFileSync} from 'node:fs'
import {PrismaClient} from '@prisma/client'
import {reviewTargetConfirmed} from '../../shared/site/auth-review.ts'
import {validateDomainPackage} from '../../shared/site/d005-domain.ts'
import {writeDomains} from './d005-store.mjs'
const [mode='--seed',file='content/development/d005-reference.json']=process.argv.slice(2)
if(!['--seed','--apply','--validate'].includes(mode))throw Error('Expected --seed, --apply or --validate')
const records=validateDomainPackage(JSON.parse(readFileSync(file,'utf8')))
if(mode==='--validate'){console.log('D005_PACKAGE_VALIDATED='+records.length);process.exit(0)}
if(process.env.SKILLOR_REVIEW_AUTH!=='1'||!reviewTargetConfirmed(process.env))throw Error('Verified private development target required')
const db=new PrismaClient({datasources:{db:{url:process.env.DIRECT_URL}}})
try{const count=await writeDomains(db,mode,records);console.log('D005_DATABASE_CONTENT_READY='+count)}catch(e){console.error('D005 development import failed; transaction rolled back if not committed',e instanceof Error?e.name:'Error');process.exitCode=1}finally{await db.$disconnect()}
