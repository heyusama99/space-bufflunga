// Shared look for every material: sun-tinted haze, a soft rim of light and a richer colour grade.
// Done inside three.js shader chunks so it costs no extra passes, which matters on phones.
(function () {
  const T = THREE, S = T.ShaderChunk;
  const U = { uSunV: { value: new T.Vector3(0, 0, -1) }, uSunC: { value: new T.Color('#fff2c0') }, uRim: { value: .3 } };
  S.fog_pars_fragment += '\n#if defined(STANDARD) || defined(LAMBERT)\nuniform vec3 uSunV,uSunC;uniform float uRim;\n#endif\n';
  S.fog_fragment = `#ifdef USE_FOG
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth ); fogFactor = 1. - ( 1. - fogFactor ) * ( 1. - fogFactor * .35 );
  vec3 fogC = fogColor;
  #if defined(STANDARD) || defined(LAMBERT)
    fogC = mix( fogC, uSunC, .55 * pow( max( dot( normalize( -vViewPosition ), uSunV ), 0. ), 5. ) );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );
#endif`;
  // Sunlit sides turn warm, shaded sides turn cool blue, and edges catch a little light.
  S.opaque_fragment = `#if ( defined(STANDARD) || defined(LAMBERT) ) && defined(USE_FOG)
  { float lit = saturate( dot( reflectedLight.directDiffuse, vec3( 1. ) ) / ( dot( diffuseColor.rgb, vec3( 1. ) ) * .8 + .001 ) ); outgoingLight *= mix( vec3( .8, .9, 1.14 ), vec3( 1.07, 1.02, .94 ), lit );
    float rim = pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 3. ); outgoingLight += rim * uRim * ( uSunC * .5 + .25 ) * ( diffuseColor.rgb + .12 ); }
#endif
` + S.opaque_fragment;
  S.colorspace_fragment += `
  { vec3 gc = gl_FragColor.rgb; float gl = dot( gc, vec3( .3, .59, .11 ) ); gc = clamp( mix( vec3( gl ), gc, 1.13 ), 0., 1. ); gl_FragColor.rgb = mix( gc, gc * gc * ( 3. - 2. * gc ), .38 ); }`;
  T.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); };
  // On phones most surfaces use simpler (Lambert) lighting: on a small screen it looks nearly the same and costs the graphics chip far less.
  const LOW = matchMedia('(pointer: coarse)').matches, KEEP = ['color', 'map', 'vertexColors', 'side', 'emissive', 'emissiveIntensity', 'emissiveMap', 'flatShading', 'transparent', 'opacity', 'alphaTest', 'depthWrite', 'fog'];
  U.mat = o => { if (!LOW) return new T.MeshStandardMaterial(o); const p = {}; for (const k of KEEP) if (o[k] !== undefined) p[k] = o[k]; return new T.MeshLambertMaterial(p); };
  window.LOOK = U;
})();
