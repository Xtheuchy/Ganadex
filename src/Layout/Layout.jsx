import { StyleSheet, Text, View } from "react-native"
import Header from "../components/Header";
//Este componente se usa el app.js
//import Footer from "../components/Footer";

const Layout = ({ children, hideHeader = false }) => {
    return (
        <View style={styles.container}>
            {!hideHeader && <Header />}
            <View style={{ flex: 1 }}>
                {children}
            </View>
            {/* <Footer /> */}
        </View>
    )
}
export default Layout;
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F8FAFC",
        paddingHorizontal: 15,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff' // O el color que prefieras para el loading
    }
})