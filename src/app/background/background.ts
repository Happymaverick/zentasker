import {
  Component,
  ElementRef,
  AfterViewInit,
  OnDestroy,
  HostListener,
} from '@angular/core';
import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { BackgroundService } from './background.service';

@Component({
  selector: 'app-background',
  templateUrl: './background.html',
  styleUrl: './background.css',
})
export class Background implements AfterViewInit, OnDestroy {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private stars!: THREE.Points;
  private nebula!: THREE.Mesh;
  private clock = new THREE.Clock();
  private raf = 0;
  private mouseX = 0;
  private mouseY = 0;
  private scrollY = 0;

  constructor(private host: ElementRef<HTMLDivElement>, private backgroundService: BackgroundService) {}

  ngAfterViewInit(): void {
    this.init();
    this.animate();
  }

  private init() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 4000);
    this.camera.position.z = 50;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.4;
    this.host.nativeElement.appendChild(this.renderer.domElement);

    // === HDR GALAXY BACKGROUND ===
    const exrLoader = new EXRLoader();
    exrLoader.load(
      'assets/galaxy.exr',
      (texture) => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        this.scene.background = texture;
        this.scene.environment = texture;
      },
      undefined,
      (err) => {
        console.warn('HDR load failed, using fallback JPG', err);
        new THREE.TextureLoader().load('assets/galaxy.jpg', (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          this.scene.background = tex;
        });
      }
    )

      this.backgroundService.notifyLoaded();;

    // === LIGHTS ===
    const keyLight = new THREE.PointLight(0xffeedd, 2, 1000);
    keyLight.position.set(200, 100, -100);
    this.scene.add(keyLight);

    const backLight = new THREE.PointLight(0x3355ff, 1, 1000);
    backLight.position.set(-200, -100, 100);
    this.scene.add(backLight);

    this.scene.add(new THREE.AmbientLight(0x222233, 0.5));

    // === STARS FIELD ===
    const starCount = 2500;
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 3000;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const starMat = new THREE.PointsMaterial({
      size: 2.0,
      map: this.makeStarTexture(),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      color: 0xffffff,
    });

    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);

    // === NEBULA VOLUMETRIC CLOUD ===
    const nebulaGeo = new THREE.SphereGeometry(700, 128, 128);
    const nebulaMat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        color1: { value: new THREE.Color(0x663344) },
        color2: { value: new THREE.Color(0x111122) },
        intensity: { value: 1.0 },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        uniform float time;
        uniform vec3 color1;
        uniform vec3 color2;
        uniform float intensity;

        float noise(vec3 p) {
          return sin(p.x*0.7 + time*0.05)*0.4 +
                 sin(p.y*0.5 - time*0.03)*0.3 +
                 sin(p.z*0.6 + time*0.04)*0.3;
        }

        void main() {
          vec3 dir = normalize(vPos);
          float n = noise(dir*4.0);
          float d = smoothstep(0.3,1.0,n);
          vec3 col = mix(color2, color1, pow(d,1.8));
          gl_FragColor = vec4(col, d * 0.4 * intensity);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.nebula = new THREE.Mesh(nebulaGeo, nebulaMat);
    this.scene.add(this.nebula);

  }

  private makeStarTexture(): THREE.Texture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,0.5)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  private animate = () => {
    const t = this.clock.getElapsedTime();
    (this.nebula.material as THREE.ShaderMaterial).uniforms['time'].value = t;

    // Parallax movement
    this.camera.position.x += (this.mouseX * 0.03 - this.camera.position.x) * 0.02;
    this.camera.position.y += (-this.mouseY * 0.03 - this.camera.position.y) * 0.02;
    this.camera.lookAt(0, 0, 0);

    this.stars.rotation.y += 0.0002;
    this.nebula.rotation.y -= 0.0001;

    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.animate);
  };
  

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    this.mouseX = e.clientX - window.innerWidth / 2;
    this.mouseY = e.clientY - window.innerHeight / 2;
  }

  @HostListener('window:resize')
  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }
}
