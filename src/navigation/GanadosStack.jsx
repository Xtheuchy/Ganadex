import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ganados from '../screens/Ganados';
import GanadoDetalle from '../screens/GanadoDetalle';
import FichaAnimal from '../screens/FichaAnimal';

const Stack = createNativeStackNavigator();

const GanadosStack = () => {
    return (
        <Stack.Navigator
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="GanadosLista" component={Ganados} />
            <Stack.Screen name="GanadoDetalle" component={GanadoDetalle} />
            <Stack.Screen name="FichaAnimal" component={FichaAnimal} />
        </Stack.Navigator>
    );
};

export default GanadosStack;
