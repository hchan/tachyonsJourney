// Pure builder for the QA Chrome command line. No I/O.

/** Env for the launcher when gl is 'gpu' (Mesa d3d12 driver, Linux Chrome in WSL; the adapter name picks the NVIDIA card over the integrated GPU). */
export const GPU_ENV = {
  GALLIUM_DRIVER: 'd3d12',
  MESA_D3D12_DEFAULT_ADAPTER_NAME: 'NVIDIA',
} as const;

const GL_FLAGS = {
  swiftshader: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  // gl-egl + headless ozone: the GLX backend (`--use-angle=gl`) opens an X display, which the PC session lacks (T-0734).
  gpu: [
    '--use-gl=angle',
    '--use-angle=gl-egl',
    '--ozone-platform=headless',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
  ],
} as const;

export function chromeArgs(opts: {
  profile: string;
  gl: 'swiftshader' | 'gpu';
  extra?: string[];
}): string[] {
  return [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${opts.profile}`,
    ...GL_FLAGS[opts.gl],
    '--window-size=1280,720',
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--autoplay-policy=user-gesture-required',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    'about:blank',
    ...(opts.extra ?? []),
  ];
}
