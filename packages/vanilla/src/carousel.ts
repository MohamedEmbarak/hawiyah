import { bindCarousel, createCleanup, getCarouselState, getCarouselVisible, isDisabled } from '@hawiyah/core/internal';
import { emit, nameRoot, remember, requireText, templated, text, writeOptional, writeText, ownItems, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';

export interface CarouselOptions {
  index?: number; loop?: boolean; onIndexChange?: (index: number) => void;
  /** Accessible name of the root, unless the markup names it (data-hw-label). */
  label?: string;
  /** Name of each slide, and of each indicator and the live status while one slide is in view; position is one-based (data-hw-slide-label="{position} / {total}"). Required. */
  getSlideLabel?: string | ((position: number, total: number) => string);
  /** Status text when there are no slides (data-hw-empty-label). Required. */
  emptyLabel?: string;
  /** Optional aria-roledescription of the root and of each slide; nothing is rendered without them. */
  carouselDescription?: string; slideDescription?: string;
  /** Whether a finger or a pen turns the slides of `[data-hw-carousel-track]` (data-hw-swipe="false" for no). Default true. */
  swipe?: boolean;
  /** How many slides of `[data-hw-carousel-track]` stand side by side at most (data-hw-slides-per-view): two from 40rem of the
   * width of the carousel, three from 64rem, four from 80rem. `index` is the first one in view, and the arrows, the dots, of
   * which each stands for a page then, and a swipe turn a page. Default 1. */
  slidesPerView?: 1 | 2 | 3 | 4;
  /** Name of each dot and the live status while several slides are in view (data-hw-page-label="{page} / {pages}"). Required with `slidesPerView` above 1. */
  getPageLabel?: string | ((page: number, pages: number) => string);
  /** Shows the start of the next slide at the end of the row; a press on it turns a page (data-hw-peek). Default false. */
  peek?: boolean;
}
export interface CarouselController { readonly index: number; select(index: number): void; previous(): void; next(): void; destroy(): void }
export function createCarousel(root: HTMLElement, options: CarouselOptions = {}): CarouselController {
  const slides = ownItems<HTMLElement>(root, '[data-hw-slide]');
  const previous = ownItems<HTMLElement>(root, '[data-hw-previous]')[0] ?? null;
  const next = ownItems<HTMLElement>(root, '[data-hw-next]')[0] ?? null;
  const status = ownItems<HTMLElement>(root, '[data-hw-carousel-status]')[0];
  const track = ownItems<HTMLElement>(root, '[data-hw-carousel-track], .hw-carousel-track')[0];
  const dots = ownItems<HTMLButtonElement>(root, '[data-hw-carousel-dot]');
  const dotIndexes = dots.map((dot, position) => Number(dot.dataset.hwCarouselDot || position));
  const scope = createCleanup(); const initialText = status?.textContent; bindSettings(scope, root, 'Carousel', () => render());
  const previousDisabled = !!previous && isDisabled(previous), nextDisabled = !!next && isDisabled(next);
  const controls = ownItems<HTMLElement>(root, '.hw-carousel-controls')[0];
  const most = track ? getCarouselVisible(options.slidesPerView ?? Number(root.dataset.hwSlidesPerView || 1)) : 1, several = most > 1;
  const peek = !!track && (options.peek ?? (root.dataset.hwPeek !== undefined && root.dataset.hwPeek !== 'false'));
  const dotDisabled = dots.map(isDisabled), loop = options.loop ?? root.dataset.hwLoop === 'true', swipe = options.swipe ?? root.dataset.hwSwipe !== 'false';
  remember(scope, root, ['role', 'aria-roledescription', 'aria-label']);
  if (!root.hasAttribute('role')) root.setAttribute('role', 'region');
  nameRoot(root, 'Carousel', text(root, 'label', options.label));
  writeOptional(root, 'aria-roledescription', text(root, 'carouselDescription', options.carouselDescription));
  if (track) {
    remember(scope, root, ['style', 'data-hw-carousel-ready', 'data-hw-swipe', 'data-hw-slides-per-view', 'data-hw-peek']); root.setAttribute('data-hw-carousel-ready', ''); if (swipe) root.removeAttribute('data-hw-swipe'); else root.dataset.hwSwipe = 'false';
    if (several) root.dataset.hwSlidesPerView = String(most); else delete root.dataset.hwSlidesPerView;
    if (peek) root.dataset.hwPeek = ''; else delete root.dataset.hwPeek;
  }
  if (several && controls) {remember(scope, controls, ['data-hw-slide-count']); controls.dataset.hwSlideCount = String(slides.length);}
  slides.forEach(slide => {remember(scope, slide, ['hidden', 'inert', 'aria-hidden', 'data-hw-peeking', 'role', 'aria-label', 'aria-roledescription']); if (!slide.hasAttribute('role') && slide.tagName !== 'ARTICLE') slide.setAttribute('role', 'group'); writeOptional(slide, 'aria-roledescription', text(root, 'slideDescription', options.slideDescription));});
  [previous, next, ...dots].forEach(button => {if(button){remember(scope, button, ['disabled', 'aria-disabled']); buttonType(scope, button);}});
  dots.forEach(dot => remember(scope, dot, ['aria-label', 'aria-current', 'hidden']));
  if(status){remember(scope, status, ['role', 'aria-live']); status.setAttribute('role','status');status.setAttribute('aria-live','polite');scope.add(()=>{status.textContent=initialText??'';});}
  const start=options.index ?? Number(root.dataset.hwIndex || 0);
  let fit:number|undefined;
  const stateOf=(at:number)=>getCarouselState(at,slides.length,getCarouselVisible(most,fit),loop);
  let index=start;
  const slideLabel=templated(root,'getSlideLabel',options.getSlideLabel,(position:number,total:number)=>({position,total}));
  const pageLabel=templated(root,'getPageLabel',options.getPageLabel,(page:number,pages:number)=>({page,pages}));
  const label=(position:number)=>slideLabel(position+1,slides.length);
  const authored=new Set([...slides,...dots].filter(node=>node.hasAttribute('aria-label')));
  requireText('Carousel','getSlideLabel',text(root,'getSlideLabel',options.getSlideLabel));requireText('Carousel','emptyLabel',text(root,'emptyLabel',options.emptyLabel));
  if(several)requireText('Carousel','getPageLabel',text(root,'getPageLabel',options.getPageLabel),'slidesPerView is above 1');
  // At a bound the arrow stays focusable: aria-disabled only; the native attribute is for unavailability the reader did not cause.
  const disable=(button:HTMLElement|null,unavailable:boolean,bound=false)=>{if(!button)return;const native=button.tagName==='BUTTON';if(native)(button as HTMLButtonElement).disabled=unavailable;button.setAttribute('aria-disabled',String(native?bound&&!unavailable:unavailable||bound));};
  const render=()=>{
    const state=stateOf(index),end=state.index+state.visible,pages=state.starts.length;
    slides.forEach((slide,position)=>{const inactive=position<state.index||position>=end;slide.toggleAttribute('data-hw-peeking',peek&&position===end);slide.hidden=inactive;slide.toggleAttribute('inert',inactive);slide.setAttribute('aria-hidden',String(inactive));if(!authored.has(slide))writeText(slide,'aria-label','Carousel','getSlideLabel',label(position));});
    if(track)root.style.setProperty('--hw-carousel-index',String(state.index));
    disable(previous,previousDisabled||blocked(root)||pages<2,state.previous===undefined);
    disable(next,nextDisabled||blocked(root)||pages<2,state.next===undefined);
    // Of a page of several slides, or of the slide of a page.
    const [name,naming]=state.visible>1?['getPageLabel',(page:number)=>pageLabel(page+1,pages)] as const:['getSlideLabel',(page:number)=>label(state.starts[page]!)] as const;
    dots.forEach((dot,position)=>{
      // With several slides side by side the dots stand for the pages in their order, and the rest of them goes.
      const target=(several?state.starts[position]:dotIndexes[position]) ?? -1;const valid=Number.isInteger(target)&&target>=0&&target<slides.length;const page=several?position:target;
      if(several)dot.hidden=!valid;
      disable(dot,dotDisabled[position]||blocked(root)||!valid);if(page===state.page&&valid)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');
      if(!authored.has(dot)){if(valid)writeText(dot,'aria-label','Carousel',name,naming(page));else dot.removeAttribute('aria-label');}
    });
    if(status){const message=slides.length?naming(state.page):text(root,'emptyLabel',options.emptyLabel);status.textContent=requireText('Carousel',slides.length?name:'emptyLabel',message)?message!:'';}
  };
  const change=(next:number)=>{if(next===index)return;index=next;render();emit<'Carousel'>(root,{index});options.onIndexChange?.(index);};
  const select=(nextIndex:number)=>{if(scope.destroyed||blocked(root)||!slides.length||!Number.isFinite(nextIndex))return;const rounded=Math.floor(nextIndex);change(stateOf(loop?((rounded%slides.length)+slides.length)%slides.length:rounded).index);};
  const turn=(direction:-1|1)=>{const state=stateOf(index);select((direction>0?state.next:state.previous)??index);};
  if(previous)scope.listen(previous,'click',event=>{event.preventDefault();if(!isDisabled(previous))turn(-1);});
  if(next)scope.listen(next,'click',event=>{event.preventDefault();if(!isDisabled(next))turn(1);});
  // Another width keeps the first slide in view, except at the end of the row.
  if(track)scope.add(bindCarousel(root,track,{getState:()=>stateOf(index),canSwipe:()=>swipe&&!blocked(root),onTurn:turn,onFit:(room,first)=>{const before=stateOf(index);fit=room;if(first)return;const after=stateOf(before.index);if(after.visible!==before.visible){render();change(after.index);}}}).destroy);
  dots.forEach((dot,position)=>scope.listen(dot,'click',event=>{event.preventDefault();if(!isDisabled(dot))select((several?stateOf(index).starts[position]:dotIndexes[position]) ?? Number.NaN);}));
  index=stateOf(index).index;watchDisabled(scope,root,render);render();return{get index(){return index;},select,previous:()=>turn(-1),next:()=>turn(1),destroy:()=>scope.destroy()};
}
