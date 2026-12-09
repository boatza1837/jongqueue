import {handler} from '../server.js';

export default function(req,res) {
 const url=new URL(req.url,'https://localhost');
 const route=url.searchParams.get('route');
 if(route){
  url.searchParams.delete('route');
  req.url='/api/'+route+(url.search||'');
 }
 return handler(req,res);
}
