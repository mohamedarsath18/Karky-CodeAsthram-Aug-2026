import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './Tooltip.css';

const VIEWPORT_PADDING = 10;

const Tooltip = ({ text, visible, position }) => {
  const tipRef = useRef(null);
  const [clampedLeft, setClampedLeft] = useState(position.left);

  useLayoutEffect(() => {
    if (!visible || !tipRef.current) {
      setClampedLeft(position.left);
      return;
    }
    const width = tipRef.current.offsetWidth || 0;
    const half = width / 2;
    const minLeft = half + VIEWPORT_PADDING;
    const maxLeft = Math.max(minLeft, window.innerWidth - half - VIEWPORT_PADDING);
    setClampedLeft(Math.min(maxLeft, Math.max(minLeft, position.left)));
  }, [visible, text, position.left]);

  const tooltipClass = `custom-tooltip ${visible ? 'visible' : ''}`;

  const style = {
    top: position.top,
    left: clampedLeft,
  };

  const node = (
    <div ref={tipRef} role="tooltip" aria-hidden={!visible} className={tooltipClass} style={style}>
      {text}
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(node, document.body);
  }
  return node;
};

export default Tooltip;
