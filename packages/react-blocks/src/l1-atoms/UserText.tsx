export interface UserTextProps {
  text: string;
  className?: string;
}

/**
 * L1 Atom — Bidirectional isolation (<bdi>) for user-authored names, emails, and titles in RTL/LTR.
 */
export function UserText({ text, className = '' }: UserTextProps) {
  return (
    <bdi dir="auto" className={className}>
      {text}
    </bdi>
  );
}
