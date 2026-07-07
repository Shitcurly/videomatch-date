import { ThreadSkeleton } from "@/components/chat/chat-skeletons";

// Renders inside messages/layout.tsx (AppShell + inbox visible), so opening a
// conversation shows a threaded skeleton in the thread pane instead of a blank
// gap while the thread route loads.
export default function MessageThreadLoading() {
  return <ThreadSkeleton />;
}
