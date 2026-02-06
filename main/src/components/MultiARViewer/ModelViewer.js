import React from 'react';

const ModelViewer = ({ model, index, onClick }) => {
  return (
    <div 
      id={`item${index}`}
      className="model-viewer-container"
      onClick={() => onClick(index)}
    >
      <model-viewer
        src={model}
        alt={`Furniture item ${index}`}
        camera-controls
        auto-rotate
        ar
        ar-modes="webxr scene-viewer quick-look"
        disable-zoom
      ></model-viewer>
    </div>
  );
};

export default ModelViewer;
