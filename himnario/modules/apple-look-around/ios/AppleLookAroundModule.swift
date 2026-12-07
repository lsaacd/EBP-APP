import CoreLocation
import ExpoModulesCore
import MapKit
import UIKit

// Look Around is presented with Apple's own MKLookAroundViewController, full
// screen and directly (not embedded in a host controller). Embedded, MapKit
// treats it as a static preview that only becomes interactive after a tap;
// presented directly it is interactive immediately and brings its own close
// button and place label.
//
// In v2.1.0, when a street address (`primaryTitle` + optional `secondaryTitle`)
// is supplied, we first resolve a real street-front MKMapItem via MKLocalSearch
// within 250 m of the verified church coordinates so MapKit aims the Look Around
// camera directly toward the temple entrance rather than a nearby side street.
public class AppleLookAroundModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AppleLookAround")

    AsyncFunction("isAvailable") { (lat: Double, lng: Double, promise: Promise) in
      if #available(iOS 16.0, *) {
        let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lng)
        let request = MKLookAroundSceneRequest(coordinate: coordinate)
        request.getSceneWithCompletionHandler { scene, _ in
          promise.resolve(scene != nil)
        }
      } else {
        promise.resolve(false)
      }
    }

    // `secondaryTitle` and `doneLabel` are accepted for compatibility with the
    // JavaScript already shipped; Apple's full-screen UI supplies its own.
    AsyncFunction("presentLookAround") { (lat: Double, lng: Double, primaryTitle: String?, secondaryTitle: String?, doneLabel: String?, promise: Promise) in
      if #available(iOS 16.0, *) {
        let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lng)
        guard CLLocationCoordinate2DIsValid(coordinate) else {
          promise.resolve(false)
          return
        }

        let trimmedPrimary = primaryTitle?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let trimmedSecondary = secondaryTitle?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""

        let fallbackFlow: () -> Void = {
          let fallbackItem = MKMapItem(placemark: MKPlacemark(coordinate: coordinate))
          if !trimmedPrimary.isEmpty {
            fallbackItem.name = trimmedPrimary
          }
          let placeRequest = MKLookAroundSceneRequest(mapItem: fallbackItem)
          placeRequest.getSceneWithCompletionHandler { placeScene, _ in
            if let scene = placeScene {
              Self.present(scene: scene, promise: promise)
              return
            }
            let nearbyRequest = MKLookAroundSceneRequest(coordinate: coordinate)
            nearbyRequest.getSceneWithCompletionHandler { nearbyScene, _ in
              guard let scene = nearbyScene else {
                promise.resolve(false)
                return
              }
              Self.present(scene: scene, promise: promise)
            }
          }
        }

        if !trimmedPrimary.isEmpty {
          let query = trimmedSecondary.isEmpty ? trimmedPrimary : "\(trimmedPrimary), \(trimmedSecondary)"
          let searchReq = MKLocalSearch.Request()
          searchReq.naturalLanguageQuery = query
          searchReq.region = MKCoordinateRegion(
            center: coordinate,
            latitudinalMeters: 350,
            longitudinalMeters: 350
          )

          let targetLocation = CLLocation(latitude: lat, longitude: lng)
          MKLocalSearch(request: searchReq).start { response, _ in
            // Pick the closest resolved street-front MKMapItem within 250 m so we never
            // jump to a similarly-named street in another city.
            let bestItem = response?.mapItems
              .compactMap { item -> (MKMapItem, CLLocationDistance)? in
                let loc = item.placemark.location ?? CLLocation(
                  latitude: item.placemark.coordinate.latitude,
                  longitude: item.placemark.coordinate.longitude
                )
                let dist = loc.distance(from: targetLocation)
                return dist <= 250 ? (item, dist) : nil
              }
              .min(by: { $0.1 < $1.1 })?.0

            if let resolved = bestItem {
              MKLookAroundSceneRequest(mapItem: resolved).getSceneWithCompletionHandler { scene, _ in
                if let resolvedScene = scene {
                  Self.present(scene: resolvedScene, promise: promise)
                } else {
                  fallbackFlow()
                }
              }
            } else {
              fallbackFlow()
            }
          }
        } else {
          fallbackFlow()
        }
      } else {
        promise.resolve(false)
      }
    }

    // Computes real road driving distance (meters) and traffic-aware travel time
    // (seconds) via Apple MapKit MKDirections, matching Apple Maps exactly.
    AsyncFunction("getDrivingEstimate") { (fromLat: Double, fromLng: Double, toLat: Double, toLng: Double, promise: Promise) in
      let sourceCoord = CLLocationCoordinate2D(latitude: fromLat, longitude: fromLng)
      let destCoord = CLLocationCoordinate2D(latitude: toLat, longitude: toLng)
      guard CLLocationCoordinate2DIsValid(sourceCoord), CLLocationCoordinate2DIsValid(destCoord) else {
        promise.resolve(nil)
        return
      }
      let request = MKDirections.Request()
      request.source = MKMapItem(placemark: MKPlacemark(coordinate: sourceCoord))
      request.destination = MKMapItem(placemark: MKPlacemark(coordinate: destCoord))
      request.transportType = .automobile
      let directions = MKDirections(request: request)
      directions.calculateETA { response, _ in
        if let eta = response, eta.distance > 0, eta.expectedTravelTime > 0 {
          promise.resolve([
            "distanceMeters": eta.distance,
            "expectedTravelTimeSeconds": eta.expectedTravelTime
          ])
          return
        }
        MKDirections(request: request).calculate { routeResponse, _ in
          if let route = routeResponse?.routes.first, route.distance > 0 {
            promise.resolve([
              "distanceMeters": route.distance,
              "expectedTravelTimeSeconds": route.expectedTravelTime
            ])
          } else {
            promise.resolve(nil)
          }
        }
      }
    }
  }

  @available(iOS 16.0, *)
  private static func present(scene: MKLookAroundScene, promise: Promise) {
    DispatchQueue.main.async {
      guard let topVC = Self.topViewController() else {
        promise.resolve(false)
        return
      }
      let lookAround = MKLookAroundViewController(scene: scene)
      lookAround.isNavigationEnabled = true
      lookAround.showsRoadLabels = true
      lookAround.modalPresentationStyle = .fullScreen
      topVC.present(lookAround, animated: true) {
        promise.resolve(true)
      }
    }
  }

  private static func topViewController() -> UIViewController? {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let keyWindow = scenes
      .flatMap { $0.windows }
      .first { $0.isKeyWindow } ?? scenes.flatMap { $0.windows }.first
    var top = keyWindow?.rootViewController
    while let presented = top?.presentedViewController {
      top = presented
    }
    return top
  }
}
