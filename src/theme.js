import { MD3LightTheme as DefaultTheme } from 'react-native-paper';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#4CAF50', // green for cleanliness
    secondary: '#81C784',
    background: '#E8F5E9', // light green background
    surface: '#FFFFFF',
    text: '#1B5E20',
    error: '#D32F2F',
    onPrimary: '#FFFFFF',
    onBackground: '#1B5E20',
  },
  roundness: 8,
};

export default theme;