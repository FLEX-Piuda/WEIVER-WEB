import type { Decorator } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';

import { GlobalHeader } from '@/components/common/global-header';
import { HeaderProfileMenu } from '@/components/common/header-profile-menu';
import { MemberHeaderNavigation } from '@/components/common/member-header-navigation';
import { PREPARATION_PATH } from '@/lib/preparation-paths';

export const withPreparationHeader: Decorator = (Story) => (
  <>
    <MemoryRouter initialEntries={[PREPARATION_PATH]}>
      <GlobalHeader
        navigation={<MemberHeaderNavigation />}
        profile={<HeaderProfileMenu fullName="김민채" />}
      />
    </MemoryRouter>
    <Story />
  </>
);
