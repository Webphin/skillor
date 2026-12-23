import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { templates, visual } from '../../shared/site/visuals.ts'

const [action, folder, name, input] = process.argv.slice(2)
if (action === 'templates') {
  console.table(templates)
} else if (action === 'find' && folder) {
  for (const file of readdirSync(folder).filter(item => item.endsWith('.json'))) {
    const spec = visual(readFileSync(join(folder,file),'utf8'))
    if (spec && [file,spec.title,spec.description,spec.renderer].join(' ').toLowerCase().includes((name || '').toLowerCase())) {
      console.log(file, spec.renderer, spec.title)
    }
  }
} else if (folder && name && /^[a-z0-9-]+-v[1-9][0-9]*$/.test(name) && ['promote','insert'].includes(action)) {
  const path = join(folder,name+'.json')
  const source = readFileSync(action === 'promote' ? input : path,'utf8')
  if (!visual(source)) throw Error('Invalid chart data, description, renderer or attribution')
  if (action === 'promote') {
    mkdirSync(folder,{recursive:true})
    writeFileSync(path,source,{flag:'wx'})
  } else {
    console.log('~~~visual\n'+JSON.stringify(visual(source))+'\n~~~')
  }
} else throw Error('Use templates, find DIR [term], promote DIR NAME-v1 SOURCE.json or insert DIR NAME-v1')
