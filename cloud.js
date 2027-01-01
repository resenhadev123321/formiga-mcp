import {startCloud} from './server.js'

try{
 const service=await startCloud()
 console.log('Formiga MCP cloud • porta '+service.port)
 const stop=async()=>{
  try{await service.close();process.exitCode=0}
  catch{process.exitCode=1}
 }
 process.once('SIGINT',stop)
 process.once('SIGTERM',stop)
}catch(error){
 console.error('Formiga MCP cloud: '+(error.publicMessage||error.code||'Confira as configurações e a conexão PostgreSQL.'))
 process.exitCode=1
}
