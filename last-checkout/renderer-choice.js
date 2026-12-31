// Some Windows drivers expose navigator.gpu but no usable adapter. Never
// request a WebGPU canvas context before an adapter AND device are available:
// an HTML canvas cannot change context type once a context has been created.
export async function chooseDevice(gpu,preferGL=false,deadline=4200){
  if(preferGL||!gpu||typeof gpu.requestAdapter!=='function')return null
  let expired=false,timer
  const attempt=async()=>{
    for(const option of [{powerPreference:'high-performance'},undefined]){
      if(expired)return null
      try{
        const adapter=await gpu.requestAdapter(option)
        if(!adapter||adapter.info?.isFallbackAdapter||adapter.isFallbackAdapter||expired)continue
        const device=await adapter.requestDevice()
        if(expired){device?.destroy();return null}
        if(device)return {adapter,device}
      }catch{
        // Policies and graphics drivers may reject either promise. A second
        // preference-free attempt can still succeed on a different adapter.
      }
    }
    return null
  }
  try{
    return await Promise.race([attempt(),new Promise(resolve=>{
      timer=setTimeout(()=>{expired=true;resolve(null)},deadline)
    })])
  }finally{clearTimeout(timer)}
}
