# Eaton xComfort

Control your Eaton xComfort wireless lights, switches and room sensors from Gladys, locally, through the xComfort Bridge.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Eaton xComfort** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Bridge IP address**: the local address of your xComfort Bridge (give it a fixed address in your router);
- **Authentication key**: the key printed on the bridge label.

Save, then use **Test the connection**. Everything stays on your local network: no cloud account is involved.

## Usage

Once connected, the bridge devices show up in the **Discovery** tab: switching actuators (switch), dimmers (light with brightness) and rooms with a temperature sensor (temperature, humidity). Add them, then use them in dashboards and scenes.

## Scenes and dashboards

- **Trigger** _Bridge status changed_: fires when the bridge becomes connected or unreachable (variable `status`).
- **Action** _Switch everything off_: switches off every xComfort light and switch that is on (output `count`).
- **Action** _Reconnect to the bridge_: opens a new session.
- **Widget** _xComfort bridge_: connection, device count, devices switched on, and a reconnect button.

## Known limits

The communication with the bridge follows the community documentation of the xComfort protocol and has not yet been validated on real hardware: please report any problem. Shutters and heating are not supported yet.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-eaton-xcomfort/issues).
