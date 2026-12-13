// The California Ave drive uses Stage's standard lighting, not the NPR paper pass.
// Convert only our two miniature props to the route's linear vertex colours.
import * as THREE from 'three';
import { laserScanTripod, waterproofSample } from './craft-props.js?v=0eb14605';

function onMap(prop) {
  prop.traverse(m => {
    if (!m.isMesh) return;
    const colors = m.geometry.attributes.color, c = new THREE.Color();
    for (let i = 0; i < colors.count; i++) {
      c.fromBufferAttribute(colors, i).convertSRGBToLinear();
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    m.material.dispose();
    m.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  });
  return prop;
}

// Enrich the existing icon builders before mergeStatic. Each prop travels,
// turns and scales with its stop, including when motion is reduced.
export function addProcessCraft(icons) {
  const decorate = (stop, build, scale, x, z) => {
    const original = icons[stop - 1];
    icons[stop - 1] = () => {
      const icon = original();
      const prop = onMap(build());
      prop.position.set(x, 0, z);
      prop.scale.setScalar(scale);
      icon.add(prop);
      return icon;
    };
  };
  decorate(1, laserScanTripod, 0.29, 0.32, 0.22);
  decorate(6, waterproofSample, 0.61, -0.16, 0.25);
  return icons;
}
