import { StyleSheet, View } from "react-native"
import Header from "../components/Header";

const Layout = ({ children, hideHeader = false }) => {
    return (
        <View style={styles.container}>
            {!hideHeader && <Header />}
            <View style={{ flex: 1 }}>
                {children}
            </View>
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
})