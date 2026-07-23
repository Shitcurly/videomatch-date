import { ThreadPaneSkeleton } from "@/components/chat/chat-skeletons";

// Renders inside messages/layout.tsx (AppShell + inbox visible), so opening a
// conversation shows a full threaded pane skeleton instead of a blank gap /
// overflowing placeholders while the thread route loads.
export default function MessageThreadLoading() {
  return <ThreadPaneSkeleton />;
}
