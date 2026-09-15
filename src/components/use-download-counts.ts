'use client';
import {useEffect,useState} from 'react';
import {API_ORIGIN} from '@/lib/releases/client.mjs';
import {loadDownloadCounts,type DownloadCounts} from '@/lib/releases/download-counts.mjs';

/** Share authoritative statistics across the aggregate and all four cards. */
export function useDownloadCounts(version: string|null) {
  const [data,setData]=useState<DownloadCounts|null>(null);
  useEffect(()=>{
    if(!version)return;
    const currentVersion=version;
    const controller=new AbortController();
    const downloadTimers=new Set<ReturnType<typeof setTimeout>>();
    let inFlight=false,queued=false;

    function refresh() {
      if(controller.signal.aborted)return;
      if(inFlight){queued=true;return;}
      inFlight=true;
      void loadDownloadCounts(currentVersion,fetch,controller.signal).then(result=>{
        if(!controller.signal.aborted)setData(result);
      }).finally(()=>{
        inFlight=false;
        if(queued){queued=false;refresh();}
      });
    }
    function refreshVisible() {
      if(document.visibilityState==='visible')refresh();
    }
    function downloadStarted(event:MouseEvent) {
      if(event.defaultPrevented || (event.type==='click'?event.button!==0:event.button!==1))return;
      const anchor=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;
      const key=anchor?.closest<HTMLElement>('article[data-asset-key]')?.dataset.assetKey;
      const name=key?.split('/').at(-1);
      if(!anchor || !key || !name || !/\.(exe|jar|zip)$/.test(name))return;
      const official=`${API_ORIGIN}/${key}`;
      const github=`https://github.com/turboism/Turboism/releases/download/v${currentVersion}/${name}`;
      if(anchor.href!==official && anchor.href!==github)return;
      // Starting a transfer is asynchronous. Reread; never optimistically add one.
      for(const timer of downloadTimers)clearTimeout(timer);
      downloadTimers.clear();
      for(const delay of [1000,3000,10000]) {
        const timer=setTimeout(()=>{downloadTimers.delete(timer);refreshVisible();},delay);
        downloadTimers.add(timer);
      }
    }
    function detailsOpened(event:Event) {
      if(event.target instanceof HTMLDetailsElement && event.target.open && event.target.matches('[data-download-count]'))refreshVisible();
    }

    refresh();
    const interval=setInterval(refreshVisible,30000);
    window.addEventListener('focus',refreshVisible);
    window.addEventListener('pageshow',refreshVisible);
    window.addEventListener('online',refreshVisible);
    document.addEventListener('visibilitychange',refreshVisible);
    document.addEventListener('click',downloadStarted);
    document.addEventListener('auxclick',downloadStarted);
    document.addEventListener('toggle',detailsOpened,true);
    return ()=>{
      controller.abort();
      clearInterval(interval);
      for(const timer of downloadTimers)clearTimeout(timer);
      window.removeEventListener('focus',refreshVisible);
      window.removeEventListener('pageshow',refreshVisible);
      window.removeEventListener('online',refreshVisible);
      document.removeEventListener('visibilitychange',refreshVisible);
      document.removeEventListener('click',downloadStarted);
      document.removeEventListener('auxclick',downloadStarted);
      document.removeEventListener('toggle',detailsOpened,true);
    };
  },[version]);
  return data?.version===version?data:null;
}
