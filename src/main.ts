import './styles/app.css';
import { initHeroCarousel } from './hero/carousel';
import { initOverlays, type OverlaysController } from './overlays/arrangements';
import { initMotoDetailPage, type MotoDetailController } from './overlays/motoDetail';

let overlays: OverlaysController | null = null;
let motoDetail: MotoDetailController | null = null;

const hero = initHeroCarousel(
  () => {
    overlays?.syncEditionUI();
  },
  (slideIdx, bikeRect) => {
    motoDetail?.open(slideIdx, bikeRect);
  },
);

overlays = initOverlays(hero, (slideIdx) => {
  motoDetail?.open(slideIdx, hero.getBikeScreenRect(slideIdx));
});

motoDetail = initMotoDetailPage({
  hero,
  onBeforeOpen: () => {
    overlays?.closeAll();
  },
  onActiveBikeChange: () => {
    overlays?.syncEditionUI();
  },
  onOpenSpecs: (slideIdx) => {
    hero.setSilentSlide(slideIdx);
    overlays?.syncEditionUI();
    overlays?.openSpecs();
  },
  onOpenContact: (slideIdx) => {
    hero.setSilentSlide(slideIdx);
    overlays?.syncEditionUI();
    overlays?.openContact('new');
  },
});

overlays.syncEditionUI();
