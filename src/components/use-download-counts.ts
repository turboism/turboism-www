'use client';
import {useEffect,useState} from 'react';
import {loadDownloadCounts,type DownloadCounts} from '@/lib/releases/download-counts.mjs';
/** One version-scoped request supplies the aggregate and all four cards. */
export function useDownloadCounts(version: string|null) {
  const [data,setData]=useState<DownloadCounts|null>(null);
  useEffect(()=>{
    if(!version)return;
    const controller=new AbortController();
    void loadDownloadCounts(version,fetch,controller.signal).then(result=>{
      if(!controller.signal.aborted)setData(result);
    });
    return ()=>controller.abort();
  },[version]);
  return data?.version===version?data:null;
}
