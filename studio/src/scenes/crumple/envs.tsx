import React from 'react';
import {Environment, Lightformer} from '@react-three/drei';

/* Reflection environments that match each set, so clear coat, chrome and varnish reflect the right world. */

/** sunny street: blue sky dome, warm sun, pale buildings at the horizon, warm grey ground */
export const StreetEnv: React.FC = () => (
  <Environment resolution={512} frames={1} environmentIntensity={0.42}>
    <color attach="background" args={['#7fb2e8']} />
    <Lightformer form="rect" intensity={1.6} color="#cfe6ff" position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[40, 40, 1]} />
    <Lightformer form="circle" intensity={14} color="#fff1d6" position={[-8, 9, 6]} scale={2.2} target={[0, 0, 0]} />
    <Lightformer form="rect" intensity={0.9} color="#f2dcb0" position={[0, 2, -14]} scale={[40, 4, 1]} target={[0, 2, 0]} />
    <Lightformer form="rect" intensity={0.5} color="#e9d6b4" position={[0, 2, 14]} scale={[40, 4, 1]} target={[0, 2, 0]} />
    <Lightformer form="rect" intensity={0.35} color="#b8ab98" position={[0, -6, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[40, 40, 1]} />
    <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[12, 5, 0]} scale={[2, 8, 1]} target={[0, 1, 0]} />
  </Environment>
);

/** design office: warm window wall on the left, cream walls, pendant lamps overhead, dark wood below */
export const OfficeEnv: React.FC = () => (
  <Environment resolution={512} frames={1} environmentIntensity={0.7}>
    <color attach="background" args={['#5a4632']} />
    <Lightformer form="rect" intensity={5} color="#ffd9a6" position={[-6, 2.6, 0]} scale={[1, 2.4, 6]} rotation={[0, Math.PI / 2, 0]} />
    <Lightformer form="rect" intensity={0.9} color="#f3e2c2" position={[0, 2, -5]} scale={[14, 4, 1]} target={[0, 1.5, 0]} />
    <Lightformer form="rect" intensity={0.6} color="#efdcbc" position={[6, 2, 0]} scale={[1, 4, 12]} rotation={[0, -Math.PI / 2, 0]} />
    {[-2.5, 0, 2.5].map((x) => <Lightformer key={x} form="circle" intensity={6} color="#ffe2b0" position={[x, 4, 0.5]} scale={0.6} rotation={[Math.PI / 2, 0, 0]} />)}
    <Lightformer form="rect" intensity={0.25} color="#7a4e2e" position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[20, 20, 1]} />
    <Lightformer form="rect" intensity={0.5} color="#a9c2ee" position={[4, 3, 7]} scale={[8, 3, 1]} target={[0, 1, 0]} />
  </Environment>
);
