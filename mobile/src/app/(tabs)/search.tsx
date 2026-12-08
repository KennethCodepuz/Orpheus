import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../../theme';

export default function SearchScreen() {
  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      <Text style={{ color: colors.textPrimary, fontSize: 24, fontWeight: 'bold' }}>Search</Text>
    </SafeAreaView>
  );
}
