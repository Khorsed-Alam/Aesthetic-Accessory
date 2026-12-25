import { LoadingState } from '@/components/common/LoadingState';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';

export function AuthLoading({ label = 'Checking your session…' }: { label?: string }) {
  return (
    <SectionWrapper surface="default" spacing="lg">
      <Container>
        <LoadingState label={label} />
      </Container>
    </SectionWrapper>
  );
}
