// Consumer-side adapter. No network activity until the caller requests a tool.
// Supply a trusted BITON base URL and register the methods in the host.
export function createBitonSource(base='https://biton.is-a.dev', fetcher=fetch){
  async function read(tool,params){
    const url=new URL('/api/mcp',base);
    url.search=new URLSearchParams({tool,...params});
    const response=await fetcher(url);
    if(!response.ok)throw Error('BITON '+tool+' HTTP '+response.status);
    return response.json();
  }
  return Object.freeze({
    search:(q,limit=6)=>read('search_designs',{q,limit}),
    summary:slug=>read('get_summary',{slug}),
    tokens:slug=>read('get_tokens',{slug}),
    file:(slug,file)=>read('get_file',{slug,file})
  });
}
