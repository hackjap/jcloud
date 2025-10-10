#!/bin/sh
kind create cluster --config kind-3node.yaml --name myk8s --image kindest/node:v1.30.6
