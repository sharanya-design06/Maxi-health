export async function api(path, options={}) {
  const res=await fetch('/api'+path,{
    ...options,
    headers:{'Content-Type':'application/json',...(options.headers||{})},
    body:options.body&&typeof options.body==='object'?JSON.stringify(options.body):options.body
  });
  const text=await res.text();
  let data={};
  try{data=text?JSON.parse(text):{};}catch{data={error:text?.trim()};}
  if(!res.ok){
    const message=data.error || (res.status===429?'Too many attempts. Please wait and try again.':`Request failed (${res.status})`);
    throw new Error(typeof message==='string'?message:'Request failed');
  }
  return data;
}
