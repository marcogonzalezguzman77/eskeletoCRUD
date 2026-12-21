export const EVIDENCE_LIMITS=Object.freeze({files:6,sessionFiles:30,totalFiles:1000,imageBytes:5*1024*1024,videoBytes:20*1024*1024,evaluationBytes:40*1024*1024,sessionBytes:60*1024*1024,totalBytes:160*1024*1024});
export const EVIDENCE_TYPES=Object.freeze(['image/jpeg','image/png','image/webp','video/mp4','video/webm']);
export const validEvidenceId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
export function evidenceLimit(type){return type.startsWith('image/')?EVIDENCE_LIMITS.imageBytes:EVIDENCE_LIMITS.videoBytes;}
