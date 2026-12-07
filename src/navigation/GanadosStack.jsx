import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ganados from '../screens/Ganados';
import GanadoDetalle from '../screens/GanadoDetalle';
import FichaAnimal from '../screens/FichaAnimal';
import HistorialInactivos from '../screens/HistorialInactivos';
import CriasLista from '../screens/CriasLista';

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
            <Stack.Screen name="HistorialInactivos" component={HistorialInactivos} />
            <Stack.Screen name="CriasLista" component={CriasLista} />
        </Stack.Navigator>
    );
};

export default GanadosStack;
