import { Redirect } from 'expo-router';

export default function TrackerTabRedirect() {
  return <Redirect href={'/tracker' as any} />;
}
