import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

/**
 * Animates an integer display value toward `target` whenever it changes,
 * for the big step-count number on Home. Built on core RN Animated (see
 * components/Button.tsx for why Reanimated worklets are avoided here).
 */
export function useCountUp(target: number, duration = 700): number {
  const [display, setDisplay] = useState(target);
  const anim = useRef(new Animated.Value(target)).current;
  const prevTarget = useRef(target);

  useEffect(() => {
    if (prevTarget.current === target) {return;}
    prevTarget.current = target;
    const listenerId = anim.addListener(({ value }) => setDisplay(Math.round(value)));
    Animated.timing(anim, { toValue: target, duration, useNativeDriver: false }).start(() => {
      anim.removeListener(listenerId);
      setDisplay(target);
    });
    return () => anim.removeListener(listenerId);
  }, [target, duration, anim]);

  return display;
}
