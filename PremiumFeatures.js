import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import Purchases from 'react-native-purchases';

const findPackage = (offering, planType) => {
  if (!offering) return null;
  const pkgs = offering.availablePackages || [];

  if (planType === 'mensile') return offering.monthly || pkgs.find(p => p.identifier.includes('month') && !p.identifier.includes('vip'));
  if (planType === 'annuale') return offering.annual || pkgs.find(p => p.identifier.includes('annual') && !p.identifier.includes('vip'));
  if (planType === 'vita') return offering.lifetime || pkgs.find(p => p.identifier.includes('lifetime'));
  if (planType === 'mensile_vip') return pkgs.find(p => p.identifier.includes('monthly_vip')) || offering.monthly;
  if (planType === 'annuale_vip') return pkgs.find(p => p.identifier.includes('annual_vip')) || offering.annual;
  return null;
};

export const Paywall = ({ hasLifetime, setHasLifetime, setDynamicPlan, setShowPaywall, onWatchAd, filter = 'all', triggerAlert, t }) => {
  const [loading, setLoading] = useState(false);
  const [offering, setOffering] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const offerings = await Purchases.getOfferings();
        if (mounted && offerings?.current) {
          setOffering(offerings.current);
        }
      } catch (e) { console.log(e); }
    })();
    return () => { mounted = false; };
  }, []);

  const getPrice = (planType, fallback) => {
    const pkg = findPackage(offering, planType);
    return pkg?.product?.priceString || fallback;
  };

  const isEntitled = (customerInfo) => {
    const active = customerInfo?.entitlements?.active || {};
    return Boolean(
      active['advancedqr_pro'] ||
      active['lifetime_access'] ||
      active['dynamic_access'] ||
      active['pro'] ||
      Object.keys(active).length > 0
    );
  };
  const handlePurchase = async (planType) => {
    setLoading(true);
    try {
      let currentOffering = offering;
      if (!currentOffering) {
        const offerings = await Purchases.getOfferings();
        currentOffering = offerings?.current || null;
        if (currentOffering) setOffering(currentOffering);
      }

      if (currentOffering && currentOffering.availablePackages.length > 0) {
        const targetPkg = findPackage(currentOffering, planType);

        if (targetPkg) {
          const { customerInfo } = await Purchases.purchasePackage(targetPkg);

          if (isEntitled(customerInfo)) {
            if (planType === 'vita') {
              setHasLifetime(true);
              setShowPaywall(false);
              triggerAlert("👑", t.lifeName, "success");
            } else if (planType.includes('mensile')) {
              setDynamicPlan('mensile');
              setShowPaywall(false);
              triggerAlert("✅", t.monthlyName, "success");
            } else if (planType.includes('annuale')) {
              setDynamicPlan('annuale');
              setShowPaywall(false);
              triggerAlert("✅", t.annualName, "success");
            }
          } else {
            triggerAlert("Info", "Acquisto registrato: riapri l'app tra qualche secondo.", "info");
          }
        } else {
          triggerAlert("Info", "Pacchetto non trovato sullo store.", "error");
        }
      } else {
        triggerAlert("Info", "Store non disponibile al momento.", "error");
      }
    } catch (e) {
      if (!e.userCancelled) {
        triggerAlert("Errore", e.message || "Pagamento non completato.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {filter === 'vip_subscriptions' ? (
          <>
            <View style={styles.vipBanner}>
              <Text style={styles.vipBadge}>{t.vipBadge}</Text>
              <Text style={styles.vipTitle}>{t.vipTitle}</Text>
              <Text style={styles.vipSubtitle}>{t.vipSub}</Text>
            </View>

            {loading && <ActivityIndicator size="large" color="#00ADB5" style={{ marginBottom: 20 }} />}

            <TouchableOpacity style={styles.card} disabled={loading} onPress={() => handlePurchase('mensile_vip')}>
              <View style={styles.promoTagCyan}>
                <Text style={styles.promoTagTextDark}>{t.vipMonthlyTag}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.planName}>{t.vipMonthlyName}</Text>
                <Text style={styles.priceCyan}>{getPrice('mensile_vip', '4,99 €')} <Text style={styles.oldPrice}>{getPrice('mensile', '9,99 €')}</Text></Text>
              </View>
              <Text style={styles.desc}>{t.monthlyDesc1}</Text>
              <Text style={styles.desc}>{t.monthlyDesc2}</Text>
              <Text style={styles.desc}>{t.monthlyDesc3}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.card, styles.cardGold]} disabled={loading} onPress={() => handlePurchase('annuale_vip')}>
              <View style={styles.promoTag}>
                <Text style={styles.promoTagText}>{t.vipAnnualTag}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={styles.planName}>{t.vipAnnualName}</Text>
                <Text style={styles.priceGold}>{getPrice('annuale_vip', '29,99 €')} <Text style={styles.oldPrice}>{getPrice('annuale', '59,99 €')}</Text></Text>
              </View>
              <Text style={styles.desc}>{t.annualDesc1}</Text>
              <Text style={styles.desc}>{t.annualDesc2}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.badge}>{t.proBadge}</Text>
            <Text style={styles.title}>{t.paywallTitle}</Text>
            <Text style={styles.subtitle}>{t.paywallSub}</Text>

            {loading && <ActivityIndicator size="large" color="#00ADB5" style={{ marginBottom: 20 }} />}

            {(filter === 'all' || filter === 'subscriptions') && (
              <>
                <TouchableOpacity style={styles.card} disabled={loading} onPress={() => handlePurchase('mensile')}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.planName}>{t.monthlyName}</Text>
                    <Text style={styles.price}>{getPrice('mensile', '9,99 €')}</Text>
                  </View>
                  <Text style={styles.desc}>{t.monthlyDesc1}</Text>
                  <Text style={styles.desc}>{t.monthlyDesc2}</Text>
                  <Text style={styles.desc}>{t.monthlyDesc3}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.card, styles.cardGold]} disabled={loading} onPress={() => handlePurchase('annuale')}>
                  <View style={styles.promoTag}>
                    <Text style={styles.promoTagText}>{t.annualTag}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.planName}>{t.annualName}</Text>
                    <Text style={styles.priceGold}>{getPrice('annuale', '59,99 €')}</Text>
                  </View>
                  <Text style={styles.desc}>{t.annualDesc1}</Text>
                  <Text style={styles.desc}>{t.annualDesc2}</Text>
                </TouchableOpacity>
              </>
            )}
            {(filter === 'all' || filter === 'lifetime') && !hasLifetime && (
              <TouchableOpacity style={[styles.card, styles.cardLifetime]} disabled={loading} onPress={() => handlePurchase('vita')}>
                <View style={styles.promoTagCyan}>
                  <Text style={styles.promoTagTextDark}>{t.lifeTag}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.planName}>{t.lifeName}</Text>
                  <Text style={styles.priceCyan}>{getPrice('vita', '99,99 €')}</Text>
                </View>
                <Text style={styles.desc}>{t.lifeDesc1}</Text>
                <Text style={styles.desc}>{t.lifeDesc2}</Text>
                <Text style={styles.desc}>{t.lifeDesc3}</Text>
              </TouchableOpacity>
            )}

            {filter !== 'lifetime' && !hasLifetime && (
              <TouchableOpacity style={styles.adBtn} disabled={loading} onPress={onWatchAd}>
                <Text style={styles.adBtnText}>{t.watchAdBtn}</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        <TouchableOpacity style={styles.closeBtn} disabled={loading} onPress={() => setShowPaywall(false)}>
          <Text style={styles.closeBtnText}>{t.continueFree}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090D1A', paddingTop: 50 },
  scroll: { padding: 20, paddingBottom: 40 },
  badge: { color: '#D4AF37', fontSize: 12, fontWeight: '800', letterSpacing: 1.5, textAlign: 'center', marginBottom: 8 },
  title: { color: '#FFF', fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  subtitle: { color: '#637394', fontSize: 14, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  vipBanner: { backgroundColor: '#141929', borderRadius: 20, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#D4AF37', alignItems: 'center' },
  vipBadge: { color: '#D4AF37', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 8 },
  vipTitle: { color: '#FFF', fontSize: 20, fontWeight: '800', textAlign: 'center', marginBottom: 10 },
  vipSubtitle: { color: '#A0AEC0', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  card: { backgroundColor: '#141929', borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#1F273D' },
  cardGold: { borderColor: '#D4AF37', borderWidth: 2 },
  cardLifetime: { borderColor: '#00ADB5', borderWidth: 2 },
  promoTag: { backgroundColor: '#D4AF37', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 10 },
  promoTagText: { color: '#090D1A', fontSize: 10, fontWeight: '800' },
  promoTagCyan: { backgroundColor: '#00ADB5', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 10 },
  promoTagTextDark: { color: '#090D1A', fontSize: 10, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  planName: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  price: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  priceGold: { color: '#D4AF37', fontSize: 18, fontWeight: '800' },
  priceCyan: { color: '#00ADB5', fontSize: 19, fontWeight: '800' },
  oldPrice: { color: '#637394', fontSize: 13, textDecorationLine: 'line-through', fontWeight: '400' },
  desc: { color: '#A0AEC0', fontSize: 13, marginBottom: 5 },
  adBtn: { backgroundColor: '#1F273D', padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 8, borderWidth: 1, borderColor: '#2F3B5C' },
  adBtnText: { color: '#00ADB5', fontWeight: '700', fontSize: 14 },
  closeBtn: { padding: 16, alignItems: 'center', marginTop: 10 },
  closeBtnText: { color: '#637394', fontSize: 13, textDecorationLine: 'underline' }
});
