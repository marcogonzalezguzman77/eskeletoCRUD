function countFiles(items = []) {
  const images = items.filter(item => item.mimeType?.startsWith('image/')).length;
  const videos = items.filter(item => item.mimeType?.startsWith('video/')).length;
  return {images, videos, total: images + videos};
}

export function recordMedia(evaluation) {
  const attached = countFiles(evaluation.attachments);
  const references = countFiles(evaluation.referenceEvidence);
  return {attached, references, total: attached.total + references.total};
}

export function mediaLabel({images, videos}) {
  return [images && `${images} ${images === 1 ? 'imagen' : 'imágenes'}`, videos && `${videos} ${videos === 1 ? 'video' : 'videos'}`].filter(Boolean).join(' · ');
}
