import Svg, { Path } from 'react-native-svg';

import { colors } from '../../../theme/tokens';

interface AppleIconProps {
  size?: number;
  color?: string;
}

export function AppleIcon({ size = 20, color = colors.textPrimary }: AppleIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        d="M16.37 12.43c.03 3.09 2.71 4.12 2.74 4.13-.02.07-.43 1.47-1.41 2.91-.85 1.25-1.73 2.49-3.12 2.52-1.36.03-1.8-.81-3.35-.81s-2.04.78-3.33.84c-1.34.06-2.36-1.35-3.22-2.59-1.76-2.55-3.1-7.21-1.3-10.36 1-1.76 2.79-2.87 4.73-2.9 1.48-.03 2.87 1 3.78 1 .9 0 2.59-1.23 4.37-1.05.74.03 2.83.3 4.17 2.26-.11.07-2.49 1.45-2.46 4.05ZM13.9 6.54c.8-.97 1.34-2.32 1.19-3.66-1.15.05-2.54.77-3.37 1.73-.74.86-1.39 2.23-1.22 3.54 1.29.1 2.61-.66 3.4-1.61Z"
        fill={color}
      />
    </Svg>
  );
}
