/*!
 *                                                                                                                         (℠)
 *  # ScrollRod: Smooth Scroller
 *
 *  * © Satoru Matsushima - https://github.com/satorumurmur/ScrollRod
 *  * Open source under the MIT license. - https://github.com/satorumurmur/ScrollRod/blob/main/LICENSE
 *
 */

export class ScrollRod {
    static Rejections = new Map();
    static cancel = (Frame) => ScrollRod.Rejections.get(Frame)?.();
    static prevent = (Eve) => Eve.preventDefault();
    static    addInterventionListener = (Frame, EL, Opt) => ['keydown', 'pointerdow', 'wheel'].forEach(EN => Frame.addEventListener   (EN, EL, Opt));
    static removeInterventionListener = (Frame, EL     ) => ['keydown', 'pointerdow', 'wheel'].forEach(EN => Frame.removeEventListener(EN, EL     ));
    constructor({ Frame, Force, Keep, Axis, Duration, ease } = {}) {
        const _ = ScrollRod;
        if(!Frame || Frame.nodeType !== 1 || !Frame.isConnected) Frame = document.scrollingElement;
        Duration = typeof Duration === 'number' ? Math.max(0, Duration) : 123;
        if(Duration && typeof ease !== 'function') ease = (_P) => _P < 0.5 ? 2 * (_P ** 2) : 1 - 2 * (_P ** 2);
        const jumpTo = this.jumpTo = (X, Y) => { Frame.scrollLeft = X; Frame.scrollTop = Y; };
        Keep = Array.isArray(Keep) ? Keep.map(K => !!K) : Keep ? [Keep === 'X', Keep === 'Y'] : Axis ? [Axis === 'Y', Axis === 'X'] : [false, false];
        this.scrollTo = (To) => {
            _.cancel(Frame);
            const StartedOn = performance.now(), Dept = [Frame.scrollLeft, Frame.scrollTop];
            let Dest, Dist, Elapsed, Canceled, recover;
            const scrollComplete   =                                    () => jumpTo(...Dest);
            const scrollInProgress = (Progress = ease(Elapsed / Duration)) => jumpTo(...[0, 1].map(i => Dept[i] + Dist[i] * Progress));
            switch(typeof To) {
                case 'number':
                    Keep[(getComputedStyle(Frame)['writing-mode']).split('-')[1] === 'tb' ? 0 : 1] = true;
                    Dest = [0, 1].map(i => !Keep[i] ? To : Dept[i]);
                    break;
                case 'string': To = document.querySelector(To);
                default: if(!To || typeof To !== 'object') {
                    Dest = Dept;
                    Dist = [0, 0];
                } else if(To instanceof HTMLElement) {
                    const ToCoord = To.getBoundingClientRect(), FrameCoord = Frame.getBoundingClientRect();
                    Dist = ['x', 'y'].map((xy, i) => !Keep[i] ? ToCoord[xy] - FrameCoord[xy] : 0);
                    Dest = [0, 1].map(i => Dept[i] + Dist[i]);
                } else {
                    if(Array.isArray(To)) Dest =         To.map((Coord, i) => typeof Coord  === 'number' && !Keep[i] ? Coord  : Dept[i]);
                    else                  Dest = ['X', 'Y'].map((XY,    i) => typeof To[XY] === 'number' && !Keep[i] ? To[XY] : Dept[i]);
                }
            }
            if(!Duration) return scrollComplete() || Promise.resolve();
            if(!Dist) Dist = [0, 1].map(i => Dest[i] - Dept[i]);
            return new Promise((resolve, reject) => {
                if(Force) _.addInterventionListener(Frame, _.prevent, { capture: true, passive: false, once: false }), recover = () => _.removeInterventionListener(Frame, _.prevent);
                else      _.addInterventionListener(Frame,    reject, { capture: true, passive: true,  once: true  }), recover = () => _.removeInterventionListener(Frame,     reject);
                _.Rejections.set(Frame, reject);
                const reqAnimFrame = window.requestAnimationFrame;
                reqAnimFrame(function scrollStep(Now) {
                    if(Canceled) return;
                    if(Duration <= (Elapsed = Now - StartedOn)) return scrollComplete() || resolve();
                    scrollInProgress();
                    reqAnimFrame(scrollStep);
                });
            }).catch(() => (Canceled = true) && Promise.reject())
            .finally(() => recover() || _.Rejections.delete(Frame));
        }
    };
};
