// The parallel downloads reconstruct exactly the data nodes that the
// standalone WebGL player reads. No extra network requests during playback.
async function enterCity(){
  const {parts,src}=JSON.parse(document.getElementById('parts').textContent)
  const loading=document.getElementById('loading')
  const label=loading.querySelector('span')
  const original=label.textContent
  label.textContent=document.documentElement.lang==='en'?'Loading Sanxingdui':'正在载入三星堆'
  const preload=document.createElement('link')
  preload.rel='preload'
  preload.as='script'
  preload.href=src
  document.head.append(preload)
  const total=parts.reduce((sum,part)=>sum+part.size,0)
  let received=0
  const maps={}
  await Promise.all(parts.map(async({url})=>{
    const response=await fetch(url)
    if(!response.ok)throw Error(url)
    const reader=response.body.getReader()
    const decoder=new TextDecoder()
    let json=''
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      received+=value.length
      loading.style.setProperty('--done',(100*received/total)+'%')
      json+=decoder.decode(value,{stream:true})
    }
    const data=JSON.parse(json+decoder.decode())
    for(const [id,value] of Object.entries(data)){
      if(id==='maps')Object.assign(maps,value)
      else document.getElementById(id).textContent=value
    }
  }))
  document.getElementById('maps').textContent=JSON.stringify(maps)
  label.textContent=original
  const script=document.createElement('script')
  script.src=src
  script.onerror=showRetry
  document.body.append(script)
}
function showRetry(){
  const button=document.createElement('button')
  button.textContent=document.documentElement.lang==='en'?'Retry loading the city':'重新载入古城'
  button.onclick=()=>location.reload()
  document.querySelector('#loading span').replaceChildren(button)
}
enterCity().catch(showRetry)
