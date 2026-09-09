import { S3Client,GetObjectCommand,PutObjectCommand } from '@aws-sdk/client-s3';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import type { MirrorStore } from './mirror';
/** No list/delete/overwrite operations; keys come exclusively from the validated plan. */
export function r2Store():MirrorStore {
  const account=process.env.R2_ACCOUNT_ID,bucket=process.env.R2_BUCKET;
  if(!account || !/^[a-f0-9]{32}$/i.test(account) || !bucket || !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))throw new Error('Set the existing R2_ACCOUNT_ID and R2_BUCKET; no bucket is created automatically');
  const accessKeyId=process.env.R2_ACCESS_KEY_ID,secretAccessKey=process.env.R2_SECRET_ACCESS_KEY;
  if(!accessKeyId || !secretAccessKey)throw new Error('Scoped R2 S3 credentials are required for publication');
  const client=new S3Client({region:'auto',endpoint:`https://${account}.r2.cloudflarestorage.com`,credentials:{accessKeyId,secretAccessKey},maxAttempts:2,requestChecksumCalculation:'WHEN_REQUIRED',responseChecksumValidation:'WHEN_REQUIRED'});
  return {
    async inspect(key) {
      try {
        const response=await client.send(new GetObjectCommand({Bucket:bucket,Key:key}),{abortSignal:AbortSignal.timeout(180000)});
        if(!response.Body || !response.ETag)throw new Error('R2 returned no object body or ETag');
        const pointer=key.startsWith('turboism/channels/'),hash=createHash('sha256'),chunks:Buffer[]=[];let size=0;
        for await(const chunk of response.Body as AsyncIterable<Uint8Array>){size+=chunk.length;if(size>(pointer?128*1024:2*1024*1024*1024))throw new Error('R2 object exceeds permitted size');hash.update(chunk);if(pointer)chunks.push(Buffer.from(chunk));}
        return {size,sha256:hash.digest('hex'),etag:response.ETag,...(pointer?{json:JSON.parse(Buffer.concat(chunks).toString('utf8'))}:{})};
      } catch(error) {if((error as {$metadata?:{httpStatusCode?:number}}).$metadata?.httpStatusCode===404)return null;throw error;}
    },
    async putImmutable(object) {
      try{await client.send(new PutObjectCommand({Bucket:bucket,Key:object.key,Body:createReadStream(object.file),ContentLength:object.size,ContentType:object.mediaType,CacheControl:'public, max-age=31536000, immutable',Metadata:{sha256:object.sha256},IfNoneMatch:'*'}),{abortSignal:AbortSignal.timeout(180000)});}
      catch(error){if((error as {$metadata?:{httpStatusCode?:number}}).$metadata?.httpStatusCode!==412)throw error;/* Concurrent identical writes are checked by inspect; different bytes fail. */}
    },
    async compareAndSwap(key,text,expectedEtag) {
      await client.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:text,ContentType:'application/json; charset=utf-8',CacheControl:'public, max-age=0, s-maxage=60, must-revalidate',...(expectedEtag?{IfMatch:expectedEtag}:{IfNoneMatch:'*'})}),{abortSignal:AbortSignal.timeout(30000)});
    },
  };
}
