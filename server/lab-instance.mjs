import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve} from 'node:path';

export function labInstance(root) {
  const hash=createHash('sha256');
  const path=realpathSync(root);
  hash.update(process.platform==='win32'?path.toLowerCase():path);
  for(const file of ['server/start.mjs','server/assistant.mjs','server/knowledge.json','server/workshop-notes.json','server/lab-instance.mjs']){
    hash.update('\0'+file+'\0');hash.update(readFileSync(resolve(root,file)));
  }
  return hash.digest('hex');
}
