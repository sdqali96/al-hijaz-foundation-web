import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function localDb(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('../drizzle/0000_enquiries.sql',import.meta.url),'utf8'));
 return {db,env:{DB:{prepare(sql){return {bind(...args){return {async run(){return db.prepare(sql).run(...args)}}}}}}}};
}
